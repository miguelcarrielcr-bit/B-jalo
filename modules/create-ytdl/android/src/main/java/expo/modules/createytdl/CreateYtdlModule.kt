package expo.modules.createytdl

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import com.yausername.ffmpeg.FFmpeg
import com.yausername.youtubedl_android.YoutubeDL
import com.yausername.youtubedl_android.YoutubeDLException
import com.yausername.youtubedl_android.YoutubeDLRequest
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicLong

class DownloadOptions : Record {
  /** "video" o "audio" (MP3) */
  @Field
  val mode: String = "video"

  /** Altura máxima en píxeles (0 = la mejor disponible) */
  @Field
  val maxHeight: Int = 0

  /** true = descargar la playlist completa */
  @Field
  val playlist: Boolean = false
}

class CreateYtdlModule : Module() {
  private val executor = Executors.newCachedThreadPool()
  private val initLock = Any()
  @Volatile private var initialized = false

  private val context: Context
    get() = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("Contexto de Android no disponible")

  override fun definition() = ModuleDefinition {
    Name("CreateYtdl")

    Events("onProgress", "onShared")

    /** Texto compartido hacia la app (botón "Compartir" de YouTube, TikTok…) al abrirla. */
    Function("consumeSharedText") {
      val activity = appContext.currentActivity
      val intent = activity?.intent
      val text = sharedTextOf(intent)
      if (text != null) intent?.removeExtra(Intent.EXTRA_TEXT)
      text
    }

    /** Texto compartido mientras la app ya estaba abierta. */
    OnNewIntent { intent ->
      val text = sharedTextOf(intent)
      if (text != null) {
        intent.removeExtra(Intent.EXTRA_TEXT)
        sendEvent("onShared", mapOf("text" to text))
      }
    }

    /** Prepara Python, yt-dlp y FFmpeg (la primera vez tarda unos segundos). */
    AsyncFunction("initAsync") { promise: Promise ->
      executor.execute {
        try {
          ensureInit()
          promise.resolve(YoutubeDL.getInstance().versionName(context) ?: "")
        } catch (e: Throwable) {
          promise.reject("E_INIT", describe(e), e)
        }
      }
    }

    /** Devuelve el JSON de yt-dlp (-J) con la info del video o de la playlist. */
    AsyncFunction("getInfoAsync") { url: String, playlist: Boolean, promise: Promise ->
      executor.execute {
        try {
          ensureInit()
          val request = YoutubeDLRequest(url)
            .addOption("-J")
            .addOption("--no-warnings")
            .addOption(if (playlist) "--yes-playlist" else "--no-playlist")
          if (playlist) request.addOption("--flat-playlist")
          val response = YoutubeDL.getInstance().execute(request, null, false, null)
          promise.resolve(response.out)
        } catch (e: YoutubeDLException) {
          promise.reject("E_INFO", cleanError(e.message), e)
        } catch (e: Throwable) {
          promise.reject("E_INFO", e.message ?: "Error desconocido", e)
        }
      }
    }

    /** Descarga y guarda en Películas/Bájalo (video) o Música/Bájalo (MP3). */
    AsyncFunction("downloadAsync") { id: String, url: String, options: DownloadOptions, promise: Promise ->
      executor.execute { runDownload(id, url, options, promise) }
    }

    /** Cancela una descarga en curso. */
    Function("cancel") { id: String ->
      YoutubeDL.getInstance().destroyProcessById(id)
    }

    /** Actualiza yt-dlp a la última versión estable (los sitios cambian a menudo). */
    AsyncFunction("updateAsync") { promise: Promise ->
      executor.execute {
        try {
          ensureInit()
          val status = YoutubeDL.getInstance().updateYoutubeDL(context, YoutubeDL.UpdateChannel.STABLE)
          promise.resolve(
            mapOf(
              "status" to (status?.name ?: "UNKNOWN"),
              "version" to (YoutubeDL.getInstance().versionName(context) ?: "")
            )
          )
        } catch (e: Throwable) {
          promise.reject("E_UPDATE", e.message ?: "No se pudo actualizar", e)
        }
      }
    }

    /** Abre un archivo descargado con la app predeterminada. */
    AsyncFunction("openFileAsync") { uri: String, mime: String ->
      val intent = Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(Uri.parse(uri), mime)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(Intent.createChooser(intent, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Comparte un archivo descargado (WhatsApp, Drive, etc.). */
    AsyncFunction("shareFileAsync") { uri: String, mime: String ->
      val intent = Intent(Intent.ACTION_SEND).apply {
        type = mime
        putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      context.startActivity(Intent.createChooser(intent, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }

  // ---------------------------------------------------------------------------

  private fun sharedTextOf(intent: Intent?): String? {
    if (intent?.action != Intent.ACTION_SEND) return null
    return intent.getStringExtra(Intent.EXTRA_TEXT)?.takeIf { it.isNotBlank() }
  }

  private fun ensureInit() {
    if (initialized) return
    synchronized(initLock) {
      if (initialized) return
      YoutubeDL.getInstance().init(context)
      FFmpeg.getInstance().init(context)
      initialized = true
    }
  }

  private fun runDownload(id: String, url: String, options: DownloadOptions, promise: Promise) {
    val workDir = File(context.cacheDir, "dl/$id")
    try {
      ensureInit()
      workDir.deleteRecursively()
      workDir.mkdirs()

      val request = YoutubeDLRequest(url)
        .addOption("-o", workDir.absolutePath + "/%(title).120B [%(id)s].%(ext)s")
        .addOption("--newline")
        .addOption("--no-mtime")
        .addOption(if (options.playlist) "--yes-playlist" else "--no-playlist")

      if (options.playlist) request.addOption("--ignore-errors")

      if (options.mode == "audio") {
        request
          .addOption("-f", "ba/b")
          .addOption("-x")
          .addOption("--audio-format", "mp3")
          .addOption("--audio-quality", "0")
          .addOption("--embed-metadata")
      } else {
        val h = options.maxHeight
        val format = if (h > 0) "bv*[height<=$h]+ba/b[height<=$h]/bv*+ba/b" else "bv*+ba/b"
        request
          .addOption("-f", format)
          // Prioriza resolución y luego H.264/AAC, que se reproducen en cualquier móvil
          .addOption("-S", "res,vcodec:h264,acodec:m4a")
          .addOption("--merge-output-format", "mp4")
      }

      val lastSent = AtomicLong(0)
      var failure: Throwable? = null
      try {
        YoutubeDL.getInstance().execute(request, id, false) { progress, eta, line ->
          val now = System.currentTimeMillis()
          val important = line.contains("Downloading item") ||
            line.startsWith("[Merger]") || line.startsWith("[ExtractAudio]")
          if (important || now - lastSent.get() > 250) {
            lastSent.set(now)
            sendEvent(
              "onProgress",
              mapOf("id" to id, "progress" to progress.toDouble(), "eta" to eta.toDouble(), "line" to line)
            )
          }
        }
      } catch (e: YoutubeDL.CanceledException) {
        promise.reject("E_CANCELED", "Descarga cancelada", e)
        return
      } catch (e: YoutubeDLException) {
        failure = e
      }

      val produced = workDir.listFiles()
        ?.filter { it.isFile && it.length() > 0 && !isTempFile(it.name) }
        ?.sortedBy { it.name }
        .orEmpty()

      if (produced.isEmpty()) {
        promise.reject("E_DOWNLOAD", cleanError(failure?.message), failure)
        return
      }

      val saved = produced.map { file -> saveToPublic(file, options.mode == "audio") }
      promise.resolve(mapOf("files" to saved, "partial" to (failure != null)))
    } catch (e: Throwable) {
      promise.reject("E_DOWNLOAD", cleanError(e.message), e)
    } finally {
      workDir.deleteRecursively()
    }
  }

  private fun isTempFile(name: String): Boolean =
    name.endsWith(".part") || name.endsWith(".ytdl") || name.contains(".temp.") ||
      name.endsWith(".webp") || name.endsWith(".jpg") || name.endsWith(".json")

  private fun mimeOf(file: File): String = when (file.extension.lowercase()) {
    "mp4" -> "video/mp4"
    "webm" -> "video/webm"
    "mkv" -> "video/x-matroska"
    "mp3" -> "audio/mpeg"
    "m4a" -> "audio/mp4"
    "opus" -> "audio/ogg"
    else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.extension.lowercase())
      ?: "application/octet-stream"
  }

  /** Copia el archivo a la galería/música del teléfono y devuelve su URI pública. */
  private fun saveToPublic(file: File, audio: Boolean): Map<String, Any?> {
    val mime = mimeOf(file)
    val isAudio = audio || mime.startsWith("audio/")
    val dirType = if (isAudio) Environment.DIRECTORY_MUSIC else Environment.DIRECTORY_MOVIES
    val size = file.length()

    val uriString: String = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val resolver = context.contentResolver
      val collection = if (isAudio) {
        MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      } else {
        MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      }
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, file.name)
        put(MediaStore.MediaColumns.MIME_TYPE, mime)
        put(MediaStore.MediaColumns.RELATIVE_PATH, "$dirType/Bajalo")
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }
      val uri = resolver.insert(collection, values)
        ?: throw IllegalStateException("No se pudo crear el archivo en la galería")
      resolver.openOutputStream(uri)?.use { out -> file.inputStream().use { it.copyTo(out) } }
        ?: throw IllegalStateException("No se pudo escribir el archivo")
      values.clear()
      values.put(MediaStore.MediaColumns.IS_PENDING, 0)
      resolver.update(uri, values, null, null)
      uri.toString()
    } else {
      @Suppress("DEPRECATION")
      val dir = File(Environment.getExternalStoragePublicDirectory(dirType), "Bajalo")
      dir.mkdirs()
      var target = File(dir, file.name)
      var n = 1
      while (target.exists()) {
        target = File(dir, "${file.nameWithoutExtension} ($n).${file.extension}")
        n++
      }
      file.copyTo(target)
      val latch = CountDownLatch(1)
      var scanned: Uri? = null
      MediaScannerConnection.scanFile(context, arrayOf(target.absolutePath), arrayOf(mime)) { _, u ->
        scanned = u
        latch.countDown()
      }
      latch.await(5, TimeUnit.SECONDS)
      (scanned ?: Uri.fromFile(target)).toString()
    }

    return mapOf(
      "name" to file.name,
      "uri" to uriString,
      "mime" to mime,
      "size" to size.toDouble(),
      "folder" to "$dirType/Bajalo"
    )
  }

  /** Mensaje con la cadena de causas, para diagnosticar fallos al iniciar. */
  private fun describe(e: Throwable): String {
    val parts = mutableListOf<String>()
    var t: Throwable? = e
    while (t != null && parts.size < 4) {
      parts.add("${t.javaClass.simpleName}: ${t.message ?: ""}")
      t = t.cause
    }
    val libDir = File(context.applicationInfo.nativeLibraryDir)
    val libs = libDir.list()?.sorted()?.joinToString(",") ?: "vacío"
    return parts.joinToString(" ← ") + " | libs(${libDir.name}): " + libs.take(300)
  }

  /** Deja solo las líneas útiles del error de yt-dlp. */
  private fun cleanError(raw: String?): String {
    if (raw.isNullOrBlank()) return "Error desconocido"
    val lines = raw.lines().map { it.trim() }.filter { it.isNotEmpty() }
    val errors = lines.filter { it.startsWith("ERROR") }
    return (if (errors.isNotEmpty()) errors else lines.takeLast(3)).joinToString("\n").take(600)
  }
}
