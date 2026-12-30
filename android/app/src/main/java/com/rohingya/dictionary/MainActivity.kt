package com.rohingya.dictionary

import android.os.Bundle
import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Navy = Color(0xFF102A43)
private val Teal = Color(0xFF12B8A6)
private val Pale = Color(0xFFF3F7FA)

data class Word(val english: String, val bangla: String, val rohingya: String, val favorite: Boolean = false)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { DictionaryApp(this) }
    }
}

@Composable
fun DictionaryApp(context: Context) {
    val prefs = remember { context.getSharedPreferences("dictionary", Context.MODE_PRIVATE) }
    val words = remember {
        mutableStateListOf<Word>().apply {
            val raw = prefs.getString("words", null)
            if (raw != null) {
                try {
                    val arr = JSONArray(raw)
                    for (i in 0 until arr.length()) {
                        val o = arr.getJSONObject(i)
                        add(Word(o.optString("en"), o.optString("bn"), o.optString("rh"), o.optBoolean("fav")))
                    }
                } catch (_: Exception) { }
            }
            if (isEmpty()) {
                add(Word("Apple", "আপেল", "𐴀𐴠𐴥𐴂𐴧𐴡𐴓𐴢"))
                add(Word("Book", "বই", "𐴑𐴞𐴃𐴝𐴁𐴢"))
                add(Word("Water", "পানি", "𐴉𐴝𐴕𐴞"))
                add(Word("School", "বিদ্যালয়", "𐴀𐴞𐴏𐴑𐴟𐴓𐴢"))
            }
        }
    }

    fun save() {
        val arr = JSONArray()
        words.forEach { w ->
            arr.put(JSONObject().put("en", w.english).put("bn", w.bangla).put("rh", w.rohingya).put("fav", w.favorite))
        }
        prefs.edit().putString("words", arr.toString()).apply()
    }

    var page by remember { mutableStateOf(0) }
    var search by remember { mutableStateOf("") }
    var showAdd by remember { mutableStateOf(false) }
    var selected by remember { mutableStateOf<Word?>(null) }

    MaterialTheme(colorScheme = lightColorScheme(primary = Navy, secondary = Teal, background = Pale)) {
        Scaffold(
            bottomBar = {
                NavigationBar(containerColor = Color.White) {
                    NavigationBarItem(selected = page == 0, onClick = { page = 0 }, icon = { Icon(Icons.Default.MenuBook, null) }, label = { Text("Dictionary") })
                    NavigationBarItem(selected = page == 1, onClick = { page = 1 }, icon = { Icon(Icons.Default.Translate, null) }, label = { Text("AI Translate") })
                    NavigationBarItem(selected = page == 2, onClick = { page = 2 }, icon = { Icon(Icons.Default.Favorite, null) }, label = { Text("Saved") })
                }
            },
            floatingActionButton = {
                if (page != 1) FloatingActionButton(onClick = { showAdd = true }, containerColor = Teal, contentColor = Color.White) {
                    Icon(Icons.Default.Add, contentDescription = "Add word")
                }
            },
            containerColor = Pale
        ) { padding ->
            Column(Modifier.fillMaxSize().padding(padding)) {
                Header()
                when (page) {
                    0 -> {
                        OutlinedTextField(
                            value = search, onValueChange = { search = it },
                            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                            placeholder = { Text("Search in three languages...") },
                            leadingIcon = { Icon(Icons.Default.Search, null) },
                            shape = RoundedCornerShape(16.dp), singleLine = true
                        )
                        Text("All words  •  ${words.size}", modifier = Modifier.padding(horizontal = 18.dp, vertical = 4.dp), color = Navy, fontWeight = FontWeight.Bold)
                        WordList(words.filter { "${it.english} ${it.bangla} ${it.rohingya}".contains(search, true) }, onClick = { selected = it })
                    }
                    1 -> TranslatePage()
                    else -> {
                        Text("Favourite words", modifier = Modifier.padding(18.dp), color = Navy, fontWeight = FontWeight.Bold)
                        WordList(words.filter { it.favorite }, onClick = { selected = it })
                    }
                }
            }
        }

        if (showAdd) AddWordDialog(
            onDismiss = { showAdd = false },
            onSave = { en, bn, rh ->
                if (en.isNotBlank() || bn.isNotBlank() || rh.isNotBlank()) {
                    words.add(0, Word(en.trim(), bn.trim(), rh.trim()))
                    save()
                }
                showAdd = false
            }
        )

        selected?.let { w ->
            AlertDialog(
                onDismissRequest = { selected = null },
                title = { Text(w.english, fontWeight = FontWeight.Bold) },
                text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("বাংলা: ${w.bangla}")
                    Text("Rohingya: ${w.rohingya.ifBlank { "Not added yet" }}")
                } },
                confirmButton = {
                    TextButton(onClick = {
                        val idx = words.indexOfFirst { it == w }
                        if (idx >= 0) words[idx] = w.copy(favorite = !w.favorite)
                        save(); selected = null
                    }) { Text(if (w.favorite) "Remove favourite" else "Add favourite") }
                },
                dismissButton = { TextButton(onClick = { selected = null }) { Text("Close") } }
            )
        }
    }
}

@Composable
fun Header() {
    Column(Modifier.fillMaxWidth().background(Navy).padding(start = 20.dp, end = 20.dp, top = 22.dp, bottom = 24.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Default.Language, contentDescription = null, tint = Teal, modifier = Modifier.size(30.dp))
            Spacer(Modifier.width(10.dp))
            Text("ROHINGYA AI", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 21.sp)
        }
        Text("TRILINGUAL DICTIONARY", color = Color(0xFFB9D8E8), fontSize = 12.sp, letterSpacing = 2.sp)
        Spacer(Modifier.height(12.dp))
        Text("English  •  বাংলা  •  Rohingya", color = Color.White, fontSize = 14.sp)
    }
}

@Composable
fun WordList(list: List<Word>, onClick: (Word) -> Unit) {
    if (list.isEmpty()) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Text("No words found. Tap + to add a word.") }
    } else {
        LazyColumn(contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(list) { w ->
                Card(Modifier.fillMaxWidth().clickable { onClick(w) }, shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(w.english.ifBlank { "—" }, color = Navy, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                            Text(w.bangla.ifBlank { "বাংলা অর্থ যোগ করা হয়নি" }, color = Color.DarkGray)
                            if (w.rohingya.isNotBlank()) Text(w.rohingya, color = Teal, fontSize = 18.sp)
                        }
                        Icon(if (w.favorite) Icons.Default.Favorite else Icons.Default.ChevronRight, null, tint = if (w.favorite) Teal else Color.Gray)
                    }
                }
            }
        }
    }
}

@Composable
fun AddWordDialog(onDismiss: () -> Unit, onSave: (String, String, String) -> Unit) {
    var en by remember { mutableStateOf("") }
    var bn by remember { mutableStateOf("") }
    var rh by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add a new word", color = Navy, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(en, { en = it }, label = { Text("English word") }, singleLine = true)
                OutlinedTextField(bn, { bn = it }, label = { Text("বাংলা অর্থ") }, singleLine = true)
                OutlinedTextField(rh, { rh = it }, label = { Text("Rohingya (Hanifi script)") }, singleLine = true)
            }
        },
        confirmButton = { Button(onClick = { onSave(en, bn, rh) }, colors = ButtonDefaults.buttonColors(containerColor = Teal)) { Text("Save word") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}

@Composable
fun TranslatePage() {
    var source by remember { mutableStateOf("English") }
    var target by remember { mutableStateOf("Bangla") }
    var input by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    Column(Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("AI Translation", color = Navy, fontWeight = FontWeight.Bold, fontSize = 22.sp)
        Text("Translate between English, Bangla and Rohingya.", color = Color.Gray)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            LanguageMenu(source, { source = it }, Modifier.weight(1f))
            Icon(Icons.Default.ArrowForward, null, Modifier.align(Alignment.CenterVertically), tint = Teal)
            LanguageMenu(target, { target = it }, Modifier.weight(1f))
        }
        OutlinedTextField(input, { input = it }, modifier = Modifier.fillMaxWidth().height(130.dp), label = { Text("Enter a word or sentence") })
        Button(onClick = { result = "AI translation needs a secure translation service to be connected. The app interface is ready; configure your own backend before publishing." }, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Teal)) {
            Icon(Icons.Default.AutoAwesome, null); Spacer(Modifier.width(8.dp)); Text("Translate with AI")
        }
        if (result.isNotBlank()) Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Column(Modifier.padding(16.dp)) {
                Text("Translation", color = Navy, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(6.dp)); Text(result)
            }
        }
        Text("Note: Rohingya translations should be reviewed by a fluent speaker for accuracy.", color = Color.Gray, fontSize = 12.sp)
    }
}

@Composable
fun LanguageMenu(value: String, onSelect: (String) -> Unit, modifier: Modifier = Modifier) {
    var expanded by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedButton(onClick = { expanded = true }, modifier = Modifier.fillMaxWidth()) { Text(value) }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            listOf("English", "Bangla", "Rohingya").forEach { lang ->
                DropdownMenuItem(text = { Text(lang) }, onClick = { onSelect(lang); expanded = false })
            }
        }
    }
}
