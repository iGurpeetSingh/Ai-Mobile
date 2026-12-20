# JNA includes optional desktop window-handling helpers. Vosk on Android does not invoke them.
-dontwarn java.awt.**
-keep class com.sun.jna.** { *; }
-keep class org.vosk.** { *; }
