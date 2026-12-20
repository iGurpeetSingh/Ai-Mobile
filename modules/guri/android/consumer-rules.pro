# JNA exposes optional desktop-only AWT helpers in its shared Java API.
# Android never calls those helpers. Preserve the native binding names and
# suppress only the known absent desktop class reported by R8.
-dontwarn java.awt.Component
-keep class com.sun.jna.** { *; }
-keep class org.vosk.** { *; }
