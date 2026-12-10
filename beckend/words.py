import random
import string

WORDS_EN = [
    "system", "network", "protocol", "binary", "kernel", "server", "client", "socket",
    "packet", "buffer", "memory", "thread", "process", "compile", "execute", "syntax",
    "variable", "function", "object", "module", "library", "framework", "database", "query",
    "index", "table", "column", "record", "encrypt", "decrypt", "cipher", "token",
    "access", "denied", "granted", "terminal", "command", "script", "shell", "root",
    "admin", "user", "guest", "host", "domain", "address", "gateway", "router",
    "switch", "firewall", "proxy", "tunnel", "stream", "signal", "digital", "analog",
    "virtual", "cloud", "cluster", "node", "engine", "matrix", "vector", "scalar",
    "tensor", "logic", "circuit", "silicon", "quantum", "photon", "electron", "energy",
    "velocity", "momentum", "gravity", "horizon", "eclipse", "nebula", "galaxy", "orbit",
    "planet", "asteroid", "comet", "meteor", "cosmos", "vacuum", "matter", "plasma",
    "element", "carbon", "oxygen", "hydrogen", "nitrogen", "helium", "iron", "titanium",
    "cobalt", "chrome", "silver", "platinum", "diamond", "crystal", "quartz", "granite",
    "shadow", "phantom", "stealth", "enigma", "puzzle", "riddle", "secret", "hidden",
    "silent", "rapid", "instant", "swift", "nimble", "agile", "precise", "accurate",
    "focus", "clarity", "vision", "target", "mission", "strategy", "tactic", "defense",
    "shield", "armor", "blade", "arrow", "hunter", "warrior", "knight", "samurai",
    "ronin", "shogun", "empire", "kingdom", "citadel", "fortress", "bunker", "bridge",
    "tower", "beacon", "compass", "anchor", "harbor", "vessel", "voyage", "journey"
]

WORDS_UZ = [
    "tizim", "tarmoq", "bayt", "dastur", "server", "mijoz", "xotira", "oqim",
    "jarayon", "kod", "funksiya", "obyekt", "modul", "kutubxona", "baza", "sorov",
    "indeks", "jadval", "shifr", "token", "ruxsat", "terminal", "buyruq", "skript",
    "admin", "foydalanuvchi", "manzil", "shlyuz", "brendmauer", "bulut", "klaster",
    "tugun", "mantiq", "kvars", "energiya", "tezlik", "gravitatsiya", "sayyora",
    "koinot", "vakuum", "uglerod", "kislorod", "vodorod", "azot", "temir", "olmos",
    "sir", "yashirin", "tez", "aniq", "maqsad", "strategiya", "himoya", "qalqon",
    "qilich", "jangchi", "imperiya", "qal’a", "koprik", "minoradata", "kompas",
    "sayohat", "manzara", "choqqi", "cho'l", "o'rmon", "okean", "to'fon", "momaqaldiroq",
    "qish", "bahor", "yoz", "kuz", "tong", "oqshom", "asr", "kelajak", "tarix",
    "afsona", "donolik", "ilm", "fan", "nazariya", "usul", "isbot", "formula",
    "tenglama", "raqam", "burchak", "doira", "piramida", "tartib", "xaos", "muvozanat",
    "ohang", "ovoz", "til", "so'z", "harf", "mazmun", "fikr", "ong", "idrok", "tajriba"
]

WORDS_RU = [
    "система", "сеть", "протокол", "бинарный", "ядро", "сервер", "клиент", "сокет",
    "пакет", "буфер", "память", "поток", "процесс", "компилятор", "синтаксис", "переменная",
    "функция", "объект", "модуль", "библиотека", "фреймворк", "база", "запрос", "индекс",
    "таблица", "колонка", "запись", "шифр", "токен", "доступ", "терминал", "команда",
    "скрипт", "оболочка", "рут", "админ", "пользователь", "хост", "домен", "адрес",
    "шлюз", "роутер", "фаервол", "прокси", "поток", "сигнал", "облако", "кластер"
]

WORDS_ES = [
    "sistema", "red", "protocolo", "binario", "nucleo", "servidor", "cliente", "socket",
    "paquete", "memoria", "hilo", "proceso", "compilar", "ejecutar", "sintaxis", "variable",
    "funcion", "objeto", "modulo", "libreria", "marco", "base", "consulta", "indice",
    "tabla", "registro", "cifrar", "token", "acceso", "denegado", "terminal", "comando",
    "guion", "raiz", "usuario", "invitado", "dominio", "direccion", "enrutador", "cortafuegos"
]

WORDS_DE = [
    "system", "netzwerk", "protokoll", "binaer", "kern", "server", "kunde", "socket",
    "paket", "puffer", "speicher", "prozess", "syntax", "variable", "funktion", "objekt",
    "modul", "bibliothek", "datenbank", "tabelle", "datensatz", "token", "zugriff",
    "terminal", "befehl", "skript", "admin", "benutzer", "adresse", "router", "feuermauer",
    "wolke", "knoten", "energie", "geschwindigkeit", "horizont", "galaxie", "planet"
]

WORDS_FR = [
    "systeme", "reseau", "protocole", "binaire", "noyau", "serveur", "client", "socket",
    "paquet", "memoire", "fil", "processus", "compiler", "executer", "syntaxe", "variable",
    "fonction", "objet", "module", "bibliotheque", "cadre", "base", "requete", "indice",
    "tableau", "enregistrement", "chiffrer", "jeton", "acces", "refuse", "terminal", "commande"
]

ALL_LANGS = {
    "en": WORDS_EN,
    "uz": WORDS_UZ,
    "ru": WORDS_RU,
    "es": WORDS_ES,
    "de": WORDS_DE,
    "fr": WORDS_FR
}

PUNCTUATION_END = [".", ",", "!", "?", ";", ":"]
SYMBOLS_EXTRA = ["@", "#", "$", "%", "&", "*", "+", "-", "=", "/", "~", "^"]


def generate_text(
    lang: str = "en",
    word_count: int = 50,
    capitals: bool = False,
    punctuation: bool = False,
    symbols: bool = False,
) -> list[str]:
    result: list[str] = []
    pool = ALL_LANGS.get(lang, WORDS_EN).copy()

    while len(result) < word_count:
        random.shuffle(pool)
        for base_word in pool:
            if result and result[-1].strip(string.punctuation).lower() == base_word:
                continue

            w = base_word
            if capitals and random.random() < 0.35:
                w = w.capitalize()

            if punctuation and random.random() < 0.25:
                w = w + random.choice(PUNCTUATION_END)

            if symbols and random.random() < 0.22:
                if random.random() < 0.5:
                    w = random.choice(SYMBOLS_EXTRA) + w
                else:
                    w = w + random.choice(SYMBOLS_EXTRA)

            if symbols and random.random() < 0.15:
                w = f"{w}{random.randint(10, 99)}"

            result.append(w)
            if len(result) == word_count:
                break

    return result
