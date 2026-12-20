package ai.guri

// Every hands-free call needs an explicit wake/armed command and a separate affirmative.
object GuriCommand {
    private val wake = Regex("^(?:(?:हे|हेलो|हैलो|hello|hey) +)?(?:गुरी|गूरी|गुरि|गौरी|गोरी|गुड़ी|गुडी|गुरु|गुरू|guri|gori|gauri)(?: +|$)")
    private val call = Regex("^(.+?) (?:को|ko) (?:(?:वॉइस|वॉइस़|वॉयस|voice) )?(?:कॉल|काल|कॉलिंग|फोन|फ़ोन|call|phone) (?:करो|कर दो|करिए|करना|लगाओ|लगा दो|मिलाओ|मिला दो|karo|kar do)$")
    private val altCall = Regex("^(?:कॉल|फोन|फ़ोन|call|phone) (?:करो|लगाओ|karo) (.+)$")
    private val denied = Regex("(?:^| )(?:मत|नहीं|नही|न|रद्द|cancel|no|don't|not)(?: |$)")
    private val unknown = setOf("इसको","इसे","उसको","उसे","इस","उस","किसी","him","her")
    data class Parsed(val woke: Boolean, val contact: String?, val prompt: Boolean)
    fun clean(text: String): String = text.lowercase().replace(Regex("[।,.!?]")," ").replace(Regex("\\s+")," ").trim()
    fun parse(raw: String, armed: Boolean = false): Parsed {
        val line = clean(raw)
        val w = wake.find(line)
        if (w == null && !armed) return Parsed(false,null,false)
        val body = line.substring(w?.range?.last?.plus(1) ?: 0).trim()
            .replace(Regex("^(?:(?:आप|भैया|प्लीज|please|aap) +)+"),"")
        if (denied.containsMatchIn(body)) return Parsed(w != null,null,false)
        val name = (call.matchEntire(body) ?: altCall.matchEntire(body))?.groupValues?.get(1)
        return Parsed(w != null,name?.takeUnless { it in unknown },true)
    }
    fun affirmative(raw: String): Boolean = clean(raw) in setOf("हाँ","हां","हा","हाँ करो","हां करो","हाँ कॉल करो","हां कॉल करो","हाँ कर दो","हां कर दो","yes","yes call")
}
