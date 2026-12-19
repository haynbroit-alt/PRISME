// Socle prêt à compiler en CI. Versions du document, à confirmer au
// premier build : AGP 9.2.0, Kotlin 2.4.0, Compose BOM 2026.08.00,
// Tink 1.24.0, DataStore 1.3.0, SQLCipher 4.18.0.
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}
android {
    namespace = "org.prisme.app"
    compileSdk = 37
    ndkVersion = "28.2.13676358"
    defaultConfig {
        applicationId = "org.prisme.app"
        minSdk = 26
        targetSdk = 36
        ndk { abiFilters += "arm64-v8a" }
    }
    buildFeatures { compose = true }
}
dependencies {
    implementation(platform("androidx.compose:compose-bom:2026.08.00"))
    implementation("androidx.compose.material3:material3")
    implementation("com.google.crypto.tink:tink-android:1.24.0")
    implementation("androidx.datastore:datastore:1.3.0")
    implementation("net.zetetic:sqlcipher-android:4.18.0")
    implementation("net.java.dev.jna:jna:5.18.1@aar")
}
