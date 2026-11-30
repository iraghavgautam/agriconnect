import os
import json

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(BASE_DIR, "data", "nlp", "test_real.jsonl")

# 65 manually written, natural, messy Hinglish / Hindi-transliterated / ASR-noisy sentences
# These do NOT come from any template generator.
HAND_WRITTEN = [
    [("arre", "O"), ("bhai", "O"), ("mere", "O"), ("khet", "O"), ("ka", "O"), ("tamatar", "B-CROP"), ("nikal", "O"), ("aaya", "O"), ("karib", "O"), ("350", "B-QUANTITY"), ("kilo", "B-UNIT"), ("hoga", "O"), ("28", "B-PRICE"), ("rupaye", "O"), ("mein", "O"), ("de", "O"), ("dunga", "O")],
    [("sunna", "O"), ("bhaiya", "O"), ("gehu", "B-CROP"), ("bechna", "O"), ("tha", "O"), ("paanch", "B-QUANTITY"), ("quintal", "B-UNIT"), ("hai", "O"), ("mandi", "O"), ("bhav", "O"), ("2300", "B-PRICE"), ("chal", "O"), ("raha", "O"), ("hai", "O")],
    [("uh", "O"), ("actually", "O"), ("we", "O"), ("packed", "O"), ("40", "B-QUANTITY"), ("bori", "B-UNIT"), ("pyaaz", "B-CROP"), ("yesterday", "O"), ("looking", "O"), ("for", "O"), ("around", "O"), ("24", "B-PRICE"), ("rs", "O")],
    [("aaloo", "B-CROP"), ("hai", "O"), ("kya", "O"), ("sir", "O"), ("mere", "O"), ("paas", "O"), ("18", "B-QUANTITY"), ("quintal", "B-UNIT"), ("maal", "O"), ("pada", "O"), ("hai", "O"), ("19", "B-PRICE"), ("rupaye", "O"), ("kilo", "O")],
    [("hello", "O"), ("ji", "O"), ("chawal", "B-CROP"), ("chahiye", "O"), ("kisi", "O"), ("ko", "O"), ("toh", "O"), ("batao", "O"), ("two", "B-QUANTITY"), ("ton", "B-UNIT"), ("ready", "O"), ("hai", "O"), ("46", "B-PRICE"), ("per", "O"), ("kg", "O")],
    [("dekho", "O"), ("madam", "O"), ("fresh", "O"), ("Green", "B-CROP"), ("Chilli", "I-CROP"), ("tod", "O"), ("liya", "O"), ("hai", "O"), ("120", "B-QUANTITY"), ("kg", "B-UNIT"), ("rate", "O"), ("55", "B-PRICE"), ("rupees", "O"), ("lagega", "O")],
    [("aaj", "O"), ("subah", "O"), ("hi", "O"), ("Basmati", "B-CROP"), ("Rice", "I-CROP"), ("katwaya", "O"), ("das", "B-QUANTITY"), ("quintal", "B-UNIT"), ("ke", "O"), ("aas", "O"), ("paas", "O")],
    [("sir", "O"), ("please", "O"), ("note", "O"), ("karo", "O"), ("600", "B-QUANTITY"), ("kilo", "B-UNIT"), ("Red", "B-CROP"), ("Onions", "I-CROP"), ("nashik", "O"), ("se", "O"), ("26", "B-PRICE"), ("rs", "O")],
    [("hamare", "O"), ("paas", "O"), ("25", "B-QUANTITY"), ("bags", "B-UNIT"), ("Potatoes", "B-CROP"), ("rakhe", "O"), ("hue", "O"), ("hain", "O"), ("rate", "O"), ("baad", "O"), ("mein", "O"), ("tay", "O"), ("karenge", "O")],
    [("ek", "O"), ("minute", "O"), ("haan", "O"), ("850", "B-QUANTITY"), ("kg", "B-UNIT"), ("Tomatoes", "B-CROP"), ("grade", "O"), ("A", "O"), ("quality", "O"), ("33", "B-PRICE"), ("rupaye", "O"), ("kilo", "O")],
    [("kisan", "O"), ("brother", "O"), ("here", "O"), ("got", "O"), ("3", "B-QUANTITY"), ("tonnes", "B-UNIT"), ("Wheat", "B-CROP"), ("at", "O"), ("2250", "B-PRICE"), ("per", "O"), ("quintal", "O"), ("negotiable", "O")],
    [("lehsun", "B-CROP"), ("nikala", "O"), ("hai", "O"), ("bechna", "O"), ("hai", "O"), ("200", "B-QUANTITY"), ("kilo", "B-UNIT"), ("bhav", "O"), ("90", "B-PRICE"), ("rupaye", "O")],
    [("adrak", "B-CROP"), ("ka", "O"), ("lot", "O"), ("hai", "O"), ("150", "B-QUANTITY"), ("kg", "B-UNIT"), ("clean", "O"), ("maal", "O"), ("75", "B-PRICE"), ("rs", "O"), ("kg", "O")],
    [("bhai", "O"), ("makka", "B-CROP"), ("bechna", "O"), ("hai", "O"), ("30", "B-QUANTITY"), ("quintal", "B-UNIT"), ("sukha", "O"), ("hua", "O"), ("21", "B-PRICE"), ("rupaye", "O")],
    [("sarson", "B-CROP"), ("ka", "O"), ("beej", "O"), ("hai", "O"), ("12", "B-QUANTITY"), ("bori", "B-UNIT"), ("52", "B-PRICE"), ("rupaye", "O"), ("kilo", "O"), ("bol", "O"), ("rahe", "O"), ("hain", "O")],
    [("uh", "O"), ("can", "O"), ("you", "O"), ("list", "O"), ("my", "O"), ("700", "B-QUANTITY"), ("kgs", "B-UNIT"), ("Onions", "B-CROP"), ("around", "O"), ("25", "B-PRICE"), ("rupees", "O")],
    [("hum", "O"), ("log", "O"), ("4", "B-QUANTITY"), ("tons", "B-UNIT"), ("Desi", "B-CROP"), ("Wheat", "I-CROP"), ("bhej", "O"), ("sakte", "O"), ("hain", "O"), ("24000", "B-PRICE"), ("per", "O"), ("ton", "O")],
    [("mirchi", "B-CROP"), ("laal", "O"), ("wali", "O"), ("90", "B-QUANTITY"), ("kg", "B-UNIT"), ("hai", "O"), ("65", "B-PRICE"), ("rs", "O"), ("mein", "O"), ("jaayegi", "O")],
    [("baby", "B-CROP"), ("potatoes", "I-CROP"), ("450", "B-QUANTITY"), ("kilograms", "B-UNIT"), ("fresh", "O"), ("harvest", "O"), ("22", "B-PRICE"), ("rs", "O")],
    [("five", "B-QUANTITY"), ("hundred", "I-QUANTITY"), ("kilo", "B-UNIT"), ("tamatar", "B-CROP"), ("lal", "O"), ("lal", "O"), ("30", "B-PRICE"), ("rupaye", "O")],
    [("arre", "O"), ("yaar", "O"), ("15", "B-QUANTITY"), ("quintals", "B-UNIT"), ("Rice", "B-CROP"), ("rakha", "O"), ("hai", "O"), ("4400", "B-PRICE"), ("quintal", "O")],
    [("listen", "O"), ("1100", "B-QUANTITY"), ("kg", "B-UNIT"), ("Garlic", "B-CROP"), ("ready", "O"), ("to", "O"), ("load", "O"), ("from", "O"), ("indore", "O"), ("88", "B-PRICE"), ("rs", "O")],
    [("mere", "O"), ("paas", "O"), ("sirf", "O"), ("80", "B-QUANTITY"), ("kilo", "B-UNIT"), ("Ginger", "B-CROP"), ("bacha", "O"), ("hai", "O"), ("70", "B-PRICE"), ("rupaye", "O")],
    [("pyaaz", "B-CROP"), ("ka", "O"), ("stock", "O"), ("2500", "B-QUANTITY"), ("kg", "B-UNIT"), ("shimla", "O"), ("truck", "O"), ("mein", "O"), ("27", "B-PRICE"), ("rs", "O")],
    [("gehu", "B-CROP"), ("50", "B-QUANTITY"), ("bori", "B-UNIT"), ("karnal", "O"), ("mandi", "O"), ("rate", "O"), ("23", "B-PRICE"), ("rupaye", "O")],
    [("two", "B-QUANTITY"), ("hundred", "I-QUANTITY"), ("bags", "B-UNIT"), ("Soybean", "B-CROP"), ("available", "O"), ("for", "O"), ("48", "B-PRICE"), ("rupees", "O"), ("per", "O"), ("kg", "O")],
    [("tamatar", "B-CROP"), ("tod", "O"), ("rahe", "O"), ("hain", "O"), ("kal", "O"), ("tak", "O"), ("900", "B-QUANTITY"), ("kilo", "B-UNIT"), ("ho", "O"), ("jayega", "O")],
    [("cotton", "B-CROP"), ("ka", "O"), ("20", "B-QUANTITY"), ("quintal", "B-UNIT"), ("gath", "O"), ("hai", "O"), ("6200", "B-PRICE"), ("rupaye", "O"), ("quintal", "O")],
    [("chawal", "B-CROP"), ("purana", "O"), ("wala", "O"), ("100", "B-QUANTITY"), ("bori", "B-UNIT"), ("42", "B-PRICE"), ("rs", "O"), ("kilo", "O")],
    [("aaloo", "B-CROP"), ("naya", "O"), ("nikla", "O"), ("hai", "O"), ("300", "B-QUANTITY"), ("kg", "B-UNIT"), ("16", "B-PRICE"), ("rupaye", "O"), ("de", "O"), ("do", "O")],
    [("ji", "O"), ("namaskar", "O"), ("750", "B-QUANTITY"), ("kg", "B-UNIT"), ("Tomatoes", "B-CROP"), ("chahiye", "O"), ("toh", "O"), ("29", "B-PRICE"), ("rs", "O")],
    [("bhai", "O"), ("ek", "B-QUANTITY"), ("hazaar", "I-QUANTITY"), ("kilo", "B-UNIT"), ("pyaaz", "B-CROP"), ("bhej", "O"), ("du", "O"), ("24", "B-PRICE"), ("rupaye", "O")],
    [("corn", "B-CROP"), ("sweet", "O"), ("wala", "O"), ("400", "B-QUANTITY"), ("kg", "B-UNIT"), ("hai", "O"), ("19", "B-PRICE"), ("rs", "O"), ("rate", "O")],
    [("mustard", "B-CROP"), ("seed", "O"), ("6", "B-QUANTITY"), ("quintal", "B-UNIT"), ("packed", "O"), ("at", "O"), ("5400", "B-PRICE"), ("per", "O"), ("quintal", "O")],
    [("arre", "O"), ("haan", "O"), ("220", "B-QUANTITY"), ("kilo", "B-UNIT"), ("mirchi", "B-CROP"), ("hari", "O"), ("wali", "O"), ("50", "B-PRICE"), ("rupaye", "O")],
    [("godam", "O"), ("mein", "O"), ("14", "B-QUANTITY"), ("ton", "B-UNIT"), ("Wheat", "B-CROP"), ("pada", "O"), ("hai", "O"), ("22", "B-PRICE"), ("rs", "O"), ("kilo", "O")],
    [("potatoes", "B-CROP"), ("cold", "O"), ("storage", "O"), ("se", "O"), ("1800", "B-QUANTITY"), ("kg", "B-UNIT"), ("rate", "O"), ("17", "B-PRICE"), ("rupees", "O")],
    [("onions", "B-CROP"), ("medium", "O"), ("size", "O"), ("550", "B-QUANTITY"), ("kgs", "B-UNIT"), ("asking", "O"), ("26", "B-PRICE"), ("rs", "O")],
    [("tamatar", "B-CROP"), ("crate", "O"), ("mein", "O"), ("packed", "O"), ("450", "B-QUANTITY"), ("kg", "B-UNIT"), ("31", "B-PRICE"), ("rupaye", "O")],
    [("bees", "B-QUANTITY"), ("quintal", "B-UNIT"), ("chawal", "B-CROP"), ("milega", "O"), ("45", "B-PRICE"), ("rupaye", "O"), ("kilo", "O"), ("pe", "O")],
    [("pachees", "B-QUANTITY"), ("bori", "B-UNIT"), ("gehu", "B-CROP"), ("hai", "O"), ("bhai", "O"), ("rate", "O"), ("23", "B-PRICE"), ("rs", "O")],
    [("das", "B-QUANTITY"), ("ton", "B-UNIT"), ("pyaaz", "B-CROP"), ("export", "O"), ("quality", "O"), ("28000", "B-PRICE"), ("per", "O"), ("ton", "O")],
    [("sir", "O"), ("65", "B-QUANTITY"), ("kg", "B-UNIT"), ("Ginger", "B-CROP"), ("taaza", "O"), ("hai", "O"), ("78", "B-PRICE"), ("rupees", "O")],
    [("uh", "O"), ("tomatoes", "B-CROP"), ("around", "O"), ("300", "B-QUANTITY"), ("kilo", "B-UNIT"), ("maybe", "O"), ("32", "B-PRICE"), ("rs", "O")],
    [("lehsun", "B-CROP"), ("deshi", "O"), ("110", "B-QUANTITY"), ("kg", "B-UNIT"), ("92", "B-PRICE"), ("rupaye", "O"), ("mein", "O")],
    [("wheat", "B-CROP"), ("lokwan", "O"), ("8", "B-QUANTITY"), ("quintals", "B-UNIT"), ("at", "O"), ("2450", "B-PRICE"), ("rs", "O")],
    [("rice", "B-CROP"), ("sona", "O"), ("masoori", "O"), ("1200", "B-QUANTITY"), ("kg", "B-UNIT"), ("43", "B-PRICE"), ("rupees", "O")],
    [("aaloo", "B-CROP"), ("jyoti", "O"), ("60", "B-QUANTITY"), ("bori", "B-UNIT"), ("hai", "O"), ("18", "B-PRICE"), ("rupaye", "O"), ("kilo", "O")],
    [("soybean", "B-CROP"), ("yellow", "O"), ("9", "B-QUANTITY"), ("quintal", "B-UNIT"), ("4600", "B-PRICE"), ("rs", "O"), ("per", "O"), ("quintal", "O")],
    [("chilli", "B-CROP"), ("teja", "O"), ("250", "B-QUANTITY"), ("kg", "B-UNIT"), ("115", "B-PRICE"), ("rupees", "O")],
    [("makka", "B-CROP"), ("peela", "O"), ("16", "B-QUANTITY"), ("quintal", "B-UNIT"), ("2050", "B-PRICE"), ("rupaye", "O")],
    [("sarson", "B-CROP"), ("kaali", "O"), ("500", "B-QUANTITY"), ("kilo", "B-UNIT"), ("54", "B-PRICE"), ("rs", "O")],
    [("cotton", "B-CROP"), ("kapas", "O"), ("11", "B-QUANTITY"), ("quintals", "B-UNIT"), ("6400", "B-PRICE"), ("rupaye", "O")],
    [("garlic", "B-CROP"), ("ooty", "O"), ("180", "B-QUANTITY"), ("kg", "B-UNIT"), ("95", "B-PRICE"), ("rs", "O")],
    [("red", "B-CROP"), ("onions", "I-CROP"), ("700", "B-QUANTITY"), ("kilo", "B-UNIT"), ("25", "B-PRICE"), ("rupaye", "O")],
    [("green", "B-CROP"), ("chilli", "I-CROP"), ("130", "B-QUANTITY"), ("kg", "B-UNIT"), ("52", "B-PRICE"), ("rs", "O")],
    [("basmati", "B-CROP"), ("rice", "I-CROP"), ("5", "B-QUANTITY"), ("tons", "B-UNIT"), ("65000", "B-PRICE"), ("per", "O"), ("ton", "O")],
    [("desi", "B-CROP"), ("wheat", "I-CROP"), ("1400", "B-QUANTITY"), ("kg", "B-UNIT"), ("26", "B-PRICE"), ("rupees", "O")],
    [("baby", "B-CROP"), ("potatoes", "I-CROP"), ("280", "B-QUANTITY"), ("kilo", "B-UNIT"), ("21", "B-PRICE"), ("rs", "O")],
    [("bhai", "O"), ("tamatar", "B-CROP"), ("200", "B-QUANTITY"), ("kg", "B-UNIT"), ("hi", "O"), ("hai", "O"), ("abhi", "O")],
    [("gehu", "B-CROP"), ("40", "B-QUANTITY"), ("quintal", "B-UNIT"), ("tayaar", "O"), ("hai", "O")],
    [("pyaaz", "B-CROP"), ("650", "B-QUANTITY"), ("kilo", "B-UNIT"), ("nashik", "O"), ("quality", "O"), ("24", "B-PRICE"), ("rs", "O")],
    [("aaloo", "B-CROP"), ("950", "B-QUANTITY"), ("kg", "B-UNIT"), ("19", "B-PRICE"), ("rupaye", "O"), ("kilo", "O")],
    [("chawal", "B-CROP"), ("35", "B-QUANTITY"), ("bags", "B-UNIT"), ("47", "B-PRICE"), ("rs", "O"), ("per", "O"), ("kg", "O")],
    [("ginger", "B-CROP"), ("320", "B-QUANTITY"), ("kgs", "B-UNIT"), ("72", "B-PRICE"), ("rupees", "O")],
]

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
with open(OUT_PATH, "w", encoding="utf-8") as f:
    for pairs in HAND_WRITTEN:
        tokens = [p[0] for p in pairs]
        labels = [p[1] for p in pairs]
        f.write(json.dumps({"text": " ".join(tokens), "tokens": tokens, "labels": labels}) + "\n")

print(f"Wrote {len(HAND_WRITTEN)} hand-written sentences to {OUT_PATH}")
