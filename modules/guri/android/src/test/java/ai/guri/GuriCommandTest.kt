package ai.guri
import org.junit.Assert.*
import org.junit.Test
class GuriCommandTest {
    @Test fun wakeAndCall() {
        assertEquals("सुमित भाई", GuriCommand.parse("गुरी आप सुमित भाई को कॉल करो").contact)
        assertEquals("सुमित भाई", GuriCommand.parse("गोरी सुमित भाई को फोन लगा दो").contact)
        assertEquals("सुमित", GuriCommand.parse("सुमित को वॉइस कॉल करो",true).contact)
        assertTrue(GuriCommand.parse("हे गुरी").prompt)
        assertNull(GuriCommand.parse("सुमित को कॉल करो").contact)
        assertNull(GuriCommand.parse("गुरी सुमित को कॉल मत करो").contact)
        assertNull(GuriCommand.parse("गुरी इसको कॉल करो").contact)
        assertTrue(GuriCommand.affirmative("हाँ कर दो"))
        assertFalse(GuriCommand.affirmative("हाँ नहीं"))
    }
}
