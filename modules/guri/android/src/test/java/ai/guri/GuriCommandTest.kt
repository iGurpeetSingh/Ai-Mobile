package ai.guri
fun main() {
    check(GuriCommand.parse("गुरी आप सुमित भाई को कॉल करो").contact == "सुमित भाई")
    check(GuriCommand.parse("गोरी सुमित भाई को फोन लगा दो").contact == "सुमित भाई")
    check(GuriCommand.parse("सुमित को वॉइस कॉल करो",true).contact == "सुमित")
    check(GuriCommand.parse("हे गुरी").prompt)
    check(GuriCommand.parse("सुमित को कॉल करो").contact == null)
    check(GuriCommand.parse("गुरी सुमित को कॉल मत करो").contact == null)
    check(GuriCommand.parse("गुरी इसको कॉल करो").contact == null)
    check(GuriCommand.affirmative("हाँ कर दो"))
    check(!GuriCommand.affirmative("हाँ नहीं"))
    println("9 Guri background command checks passed")
}
