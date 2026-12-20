package ai.guri

import android.app.*
import android.content.Intent
import android.media.*
import android.net.Uri
import android.os.*
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.speech.tts.TextToSpeech
import android.telecom.TelecomManager
import android.widget.Toast
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer
import java.io.File
import java.util.Locale
import java.util.zip.ZipInputStream

class GuriService : Service() {
    companion object { @Volatile var state = "" }
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var active = false
    @Volatile private var ready = false
    private var voice: TextToSpeech? = null
    private val calls by lazy { getSystemService(TelecomManager::class.java) }
    private val lock by lazy { getSystemService(KeyguardManager::class.java) }
    private val notices by lazy { getSystemService(NotificationManager::class.java) }
    override fun onBind(i: Intent?) = null
    private fun notice(label: String): Notification {
        val stop = PendingIntent.getService(this, 1, Intent(this, javaClass).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this,"guri") else Notification.Builder(this)
        return builder.setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle("Guri • $label")
            .setContentText("माइक्रोफ़ोन सक्रिय है • फ़ोन पर ही पहचान")
            .setOngoing(true).setOnlyAlertOnce(true).addAction(0,"बंद करें",stop).build()
    }
    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == "stop") { active = false; stopSelf(); return START_NOT_STICKY }
        if (active) return START_NOT_STICKY
        if (Build.VERSION.SDK_INT >= 26) notices.createNotificationChannel(NotificationChannel("guri","Guri",NotificationManager.IMPORTANCE_LOW))
        state = "तैयारी हो रही है"
        startForeground(711,notice(state))
        active = true
        voice = TextToSpeech(this) { code ->
            main.post {
                val t = voice ?: return@post
                if (code == TextToSpeech.SUCCESS && t.setLanguage(Locale.forLanguageTag("hi-IN")) >= 0) {
                    t.voices?.firstOrNull { it.locale.language == "hi" && !it.isNetworkConnectionRequired &&
                        Regex("(^|[-_])male([-_]|$)",RegexOption.IGNORE_CASE).containsMatchIn(it.name) }?.let { t.voice = it }
                    t.setPitch(0.86f)
                    ready = true
                }
            }
        }
        Thread {
            try {
                val dir = modelDir()
                Model(dir.path).use { model ->
                    repeat(200) { if (!ready && active) Thread.sleep(50) }
                    check(ready) { "हिंदी TTS इंस्टॉल करें" }
                    if (active) listen(model)
                }
            } catch (e: Throwable) {
                main.post { if (active) {
                    Toast.makeText(this,"Guri: " + (e.message ?: "माइक शुरू नहीं हुआ"),Toast.LENGTH_LONG).show()
                    stopSelf()
                } }
            }
        }.start()
        return START_NOT_STICKY
    }
    private fun modelDir(): File {
        val root = File(noBackupFilesDir,"vosk-model-small-hi-0.22")
        val marker = File(root,"complete")
        if (!marker.exists()) {
            ZipInputStream(assets.open("hindi.zip").buffered()).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    if (entry.isDirectory) continue
                    val file = File(noBackupFilesDir,entry.name)
                    require(file.canonicalPath.startsWith(root.canonicalPath + "/"))
                    file.parentFile!!.mkdirs()
                    file.outputStream().use { zip.copyTo(it) }
                }
            }
            marker.createNewFile()
        }
        return root
    }
    private fun say(text: String) {
        check(active && voice?.speak(text,TextToSpeech.QUEUE_FLUSH,null,"reply") == TextToSpeech.SUCCESS)
        Thread.sleep(450)
        while (active && voice?.isSpeaking == true) Thread.sleep(80)
        Thread.sleep(250)
    }
    private fun key(value: String): String {
        val name = value.lowercase().trim().replace(Regex(" (भाई|bhai|जी|ji)$"),"")
        if (name == "सुमित") return "sumit"
        val latin = if (Build.VERSION.SDK_INT >= 29)
            android.icu.text.Transliterator.getInstance("Devanagari-Latin; Latin-ASCII").transliterate(name) else name
        return latin.lowercase().removeSuffix("a")
    }
    private fun lookup(name: String): Map<String,String> {
        val result = mutableMapOf<String,String>()
        val wanted = key(name)
        contentResolver.query(Phone.CONTENT_URI,arrayOf(Phone.DISPLAY_NAME,Phone.NUMBER),null,null,null)?.use { rows ->
            while (rows.moveToNext()) {
                val label = rows.getString(0) ?: continue
                val number = rows.getString(1)?.replace(Regex("[ ()-]"),"") ?: continue
                if (number.matches(Regex("[+]?([0-9]{7,15})")) && key(label) == wanted) result[number] = label
            }
        }
        return result
    }
    private val command = Regex("^(?:हे )?(?:गुरी|गूरी|गौरी|गुरु|गुड़ी) (?:आप )?(.+?) को (?:वॉइस )?(?:कॉल|काल|फोन|फ़ोन) (?:करो|कर दो|लगाओ|लगा दो)$")
    private fun listen(model: Model) {
        val channel = AudioFormat.CHANNEL_IN_MONO
        val pcm = AudioFormat.ENCODING_PCM_16BIT
        val audio = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,16000,channel,pcm,
            maxOf(16000,AudioRecord.getMinBufferSize(16000,channel,pcm)*2))
        val buffer = ShortArray(1600)
        var pending: Pair<String,String>? = null
        var deadline = 0L
        try {
            state = "सुन रहा हूँ"
            notices.notify(711,notice(state))
            while (active) {
                if (lock.isDeviceLocked || calls.isInCall) {
                    pending = null
                    Thread.sleep(600)
                    continue
                }
                var text = ""
                Recognizer(model,16000f).use { rec ->
                    audio.startRecording()
                    try {
                        while (active && !lock.isDeviceLocked && !calls.isInCall) {
                            if (pending != null && SystemClock.elapsedRealtime() > deadline) { pending = null; break }
                            val n = audio.read(buffer,0,buffer.size)
                            check(n > 0) { "माइक उपलब्ध नहीं है" }
                            if (rec.acceptWaveForm(buffer,n)) {
                                text = JSONObject(rec.result).optString("text").trim()
                                if (text.isNotEmpty()) break
                            }
                        }
                    } finally { audio.stop() }
                }
                if (!active || lock.isDeviceLocked || calls.isInCall) { pending = null; continue }
                val target = pending
                pending = null
                if (target != null) {
                    if (SystemClock.elapsedRealtime() <= deadline && text in listOf("हाँ","हां","हाँ करो","हां करो","हाँ कॉल करो","हां कॉल करो")) {
                        say("हाँ भैया, अभी मैं ${target.second} को कॉल कर रहा हूँ।")
                        if (active && !lock.isDeviceLocked && !calls.isInCall) {
                            try { calls.placeCall(Uri.fromParts("tel",target.first,null),Bundle.EMPTY) }
                            catch (e: SecurityException) { say("कॉल की अनुमति नहीं मिली।") }
                            Thread.sleep(2500)
                        }
                    } else say("कॉल रद्द कर दी।")
                    continue
                }
                if (Regex("^(गुरी|गूरी|गौरी) (आप )?(इसको|उसको|इसे|उसे) (कॉल|फोन) करो$").matches(text)) { say("भैया, किसे कॉल करूँ? गुरी बोलकर नाम के साथ आदेश दो।"); continue }
                val name = command.matchEntire(text)?.groupValues?.get(1) ?: continue
                if (name in listOf("इसको","इसे","उसको","उसे","इस","उस") || name.contains("मत ") || name.contains("नहीं")) {
                    say("भैया, गुरी बोलकर नाम के साथ आदेश दो।")
                    continue
                }
                val matches = lookup(name)
                if (matches.size != 1) {
                    say(if (matches.isEmpty()) "भैया, यह नाम नहीं मिला।" else "एक से ज़्यादा नंबर हैं। ऐप में नंबर चुनें।")
                    continue
                }
                val match = matches.entries.first()
                val spoken = if (name == "सुमित भाई") name else match.value
                say("$spoken को कॉल करूँ? हाँ या नहीं बोलें।")
                pending = match.key to spoken
                deadline = SystemClock.elapsedRealtime()+10000
            }
        } finally { audio.release() }
    }
    override fun onDestroy() {
        active = false
        state = ""
        voice?.stop()
        voice?.shutdown()
        voice = null
        super.onDestroy()
    }
}
