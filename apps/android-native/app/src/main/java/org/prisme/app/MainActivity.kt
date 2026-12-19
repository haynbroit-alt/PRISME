package org.prisme.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

// Une action par écran, gros bouton dans le bas, français simple.
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Column(Modifier.fillMaxSize().padding(20.dp),
                    verticalArrangement = Arrangement.Bottom) {
                    Text("PRISME", style = MaterialTheme.typography.displayMedium)
                    Text("Charge tout : photo, vidéo, musique, lieu en 3D…")
                    Spacer(Modifier.height(24.dp))
                    Button(onClick = { /* Charger — tout est accepté */ },
                        Modifier.fillMaxWidth().height(72.dp)) {
                        Text("📂 Charger — tout est accepté")
                    }
                }
            }
        }
    }
}
