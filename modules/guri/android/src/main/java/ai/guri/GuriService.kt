package ai.guri

import android.app.*
import android.content.Intent
import android.media.*
import android.net.Uri
import android.os.*
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import android.telecom.TelecomManager
import android.widget.Toast
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer
import java.io.File
import java.util.Locale
import java.util.zip.ZipInputStream

class GuriService : Service() {
    companion object {
        @Volatile var state = ""
        @Volatile var detail = ""
        @Volatile var lastHeard = ""
        @Volatile var level = 0
    }
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var active = false
    @Volatile private var ready = false
    @Volatile private var speechResult = false
    @Volatile private var speechLatch: CountDownLatch? = null
    @Volatile private var speechId = ""
    @Volatile private var armUntil = 0L
    private var voice: TextToSpeech? = null
    private val calls by lazy { getSystemService(TelecomManager::class.java) }
    private val lock by lazy { getSystemService(KeyguardManager::class.java) }
    private val notices by lazy { getSystemService(NotificationManager::class.java) }
    override fun onBind(i: Intent?) = null
    private fun notice(label: String): Notification {
        val stop = PendingIntent.getService(this, 1, Intent(this, javaClass).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
        val arm = PendingIntent.getService(this, 2, Intent(this, javaClass).setAction("arm"), PendingIntent.FLAG_IMMUTABLE)
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this,"guri") else Notification.Builder(this)
        return builder.setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle("Guri • $label")
            .setContentText("माइक्रोफ़ोन सक्रिय है • फ़ोन पर ही पहचान")
            .setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(true).setOnlyAlertOnce(true)
            .addAction(0,"बोलें",arm).addAction(0,"बंद करें",stop).build()
    }
    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == "stop") { active = false; stopSelf(); return START_NOT_STICKY }
        if (active) {
            if (i?.action == "arm" && !lock.isDeviceLocked) {
                armUntil = SystemClock.elapsedRealtime() + 15000
                update("आदेश बोलें")
            }
            return START_NOT_STICKY
        }
        if (i?.action == "arm") { stopSelf(); return START_NOT_STICKY }
        if (Build.VERSION.SDK_INT >= 26) notices.createNotificationChannel(NotificationChannel("guri","Guri",NotificationManager.IMPORTANCE_LOW))
        detail = ""
        lastHeard = ""
        level = 0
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
                    t.setSpeechRate(0.92f)
                    t.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(id: String?) {}
                        override fun onDone(id: String?) { if (id == speechId) { speechResult = true; speechLatch?.countDown() } }
                        @Deprecated("Android callback")
                        override fun onError(id: String?) { if (id == speechId) speechLatch?.countDown() }
                    })
                    ready = true
                } else {
                    detail = "हिंदी आवाज़ उपलब्ध नहीं। फोन की Text-to-speech settings में Hindi voice डाउनलोड करें।"
                }
            }
        }
        Thread {
            try {
                val dir = modelDir()
                Model(dir.path).use { model ->
                    // The mic and model work independently from the optional TTS engine.
                    val until = SystemClock.elapsedRealtime() + 6000
                    while (!ready && active && detail.isEmpty() && SystemClock.elapsedRealtime() < until) Thread.sleep(50)
                    if (active) {
                        if (ready) say("गुरी तैयार है। आप होम स्क्रीन पर जाकर भी गुरी बोल सकते हैं।")
                        else detail = "हिंदी voice तैयार नहीं। पहचान जारी है। Text-to-speech settings जाँचें।"
                        listen(model)
                    }
                }
            } catch (e: Throwable) {
                main.post { if (active) {
                    detail = "Guri: " + (e.message ?: "माइक शुरू नहीं हुआ")
                    Toast.makeText(this,detail,Toast.LENGTH_LONG).show()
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
    private fun update(label: String) {
        if (!active) return
        state = label
        notices.notify(711,notice(label))
    }
    private fun say(text: String): Boolean {
        if (!active || !ready) {
            detail = "हिंदी आवाज़ उपलब्ध नहीं। " + text
            return false
        }
        update("जवाब दे रहा हूँ")
        val latch = CountDownLatch(1)
        speechLatch = latch
        speechResult = false
        speechId = System.nanoTime().toString()
        val result = voice?.speak(text,TextToSpeech.QUEUE_FLUSH,null,speechId)
        if (result != TextToSpeech.SUCCESS) {
            detail = "Voice playback शुरू नहीं हुई। Hindi TTS settings जाँचें।"
            speechLatch = null
            return false
        }
        val until = SystemClock.elapsedRealtime() + 15000
        while (active && SystemClock.elapsedRealtime() < until && !latch.await(150,TimeUnit.MILLISECONDS)) {}
        val spoken = active && speechResult
        if (!spoken) { voice?.stop(); detail = "Voice reply पूरी नहीं हुई। Hindi TTS settings जाँचें।" }
        speechLatch = null
        Thread.sleep(250)
        return spoken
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
    private fun listen(model: Model) {
        val channel = AudioFormat.CHANNEL_IN_MONO
        val pcm = AudioFormat.ENCODING_PCM_16BIT
        val minimum = AudioRecord.getMinBufferSize(16000,channel,pcm)
        check(minimum > 0) { "16kHz microphone उपलब्ध नहीं है" }
        val audio = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,16000,channel,pcm,
            maxOf(16000,minimum*2))
        check(audio.state == AudioRecord.STATE_INITIALIZED) { audio.release(); "माइक initialize नहीं हुआ" }
        val buffer = ShortArray(1600)
        var pending: Pair<String,String>? = null
        var deadline = 0L
        try {
            while (active) {
                if (lock.isDeviceLocked || calls.isInCall) {
                    pending = null
                    armUntil = 0
                    level = 0
                    if (state != "रुका हुआ") update("रुका हुआ")
                    Thread.sleep(600)
                    continue
                }
                val armed = SystemClock.elapsedRealtime() <= armUntil
                update(if (pending != null) "हाँ या नहीं बोलें" else if (armed) "आदेश बोलें" else "गुरी सुन रहा है")
                var text = ""
                Recognizer(model,16000f).use { rec ->
                    audio.startRecording()
                    try {
                        check(audio.recordingState == AudioRecord.RECORDSTATE_RECORDING) { "Android ने microphone capture शुरू नहीं किया" }
                        while (active && !lock.isDeviceLocked && !calls.isInCall) {
                            if (pending != null && SystemClock.elapsedRealtime() > deadline) { pending = null; break }
                            val n = audio.read(buffer,0,buffer.size)
                            check(n > 0) { "माइक पढ़ नहीं पा रहा ($n)" }
                            var peak = 0
                            for (index in 0 until n) peak = maxOf(peak,kotlin.math.abs(buffer[index].toInt()))
                            level = (peak * 100 / 32768).coerceIn(0,100)
                            if (rec.acceptWaveForm(buffer,n)) {
                                text = JSONObject(rec.result).optString("text").trim()
                                if (text.isNotEmpty()) break
                            }
                        }
                    } finally { audio.stop(); level = 0 }
                }
                if (!active || lock.isDeviceLocked || calls.isInCall) { pending = null; continue }
                val target = pending
                pending = null
                if (target != null) {
                    if (SystemClock.elapsedRealtime() <= deadline && GuriCommand.affirmative(text)) {
                        lastHeard = text
                        if (say("हाँ भैया, अभी मैं ${target.second} को कॉल कर रहा हूँ।") &&
                            active && !lock.isDeviceLocked && !calls.isInCall) {
                            try { calls.placeCall(Uri.fromParts("tel",target.first,null),Bundle.EMPTY) }
                            catch (e: SecurityException) { say("कॉल की अनुमति नहीं मिली।") }
                            Thread.sleep(2500)
                        }
                    } else say("कॉल रद्द कर दी।")
                    continue
                }
                if (text.isBlank()) continue
                val parsed = GuriCommand.parse(text,SystemClock.elapsedRealtime() <= armUntil)
                if (!parsed.woke && !parsed.prompt) continue
                lastHeard = text
                armUntil = 0
                val name = parsed.contact
                if (name == null) {
                    if (parsed.prompt && say("हाँ भैया, बोलिए किसे कॉल करूँ?"))
                        armUntil = SystemClock.elapsedRealtime() + 15000
                    continue
                }
                val matches = lookup(name)
                if (matches.size != 1) {
                    say(if (matches.isEmpty()) "भैया, यह नाम नहीं मिला।" else "एक से ज़्यादा नंबर हैं। ऐप में नंबर चुनें।")
                    continue
                }
                val match = matches.entries.first()
                val spoken = if (name == "सुमित भाई") name else match.value
                if (say("$spoken को कॉल करूँ? हाँ या नहीं बोलें।")) {
                    pending = match.key to spoken
                    deadline = SystemClock.elapsedRealtime()+12000
                }
            }
        } finally { audio.release() }
    }
    override fun onDestroy() {
        active = false
        state = ""
        level = 0
        speechLatch?.countDown()
        voice?.stop()
        voice?.shutdown()
        voice = null
        super.onDestroy()
    }
}
