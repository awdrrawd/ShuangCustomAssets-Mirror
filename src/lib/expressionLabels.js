import { getLanguage } from "../i18n/index.js";

/**
 * 游戏原生表情/头顶气泡的本地化名称。
 * 游戏只提供图标、不提供文字说明，因此这里按 BC 的官方 token 维护 SCA 七种语言的短标签。
 * 表里找不到的新表情仍会显示（自动拆分驼峰后的英文 token），保证后续游戏新增表情仍可选。
 *
 * 列顺序：CN, TW, EN, DE, FR, RU, UA
 */
const LANGUAGES = ["CN", "TW", "EN", "DE", "FR", "RU", "UA"];
const LABELS = {
    // Eyebrows
    Raised: ["挑眉", "挑眉", "Raised", "Angehoben", "Levés", "Подняты", "Підняті"],
    Lowered: ["压低", "壓低", "Lowered", "Gesenkt", "Baissés", "Опущены", "Опущені"],
    OneRaised: ["单挑眉", "單挑眉", "One Raised", "Ein angehoben", "Un levé", "Одна поднята", "Одна піднята"],
    Harsh: ["严厉", "嚴厲", "Harsh", "Streng", "Sévère", "Суровые", "Суворі"],
    Angry: ["愤怒", "憤怒", "Angry", "Wütend", "Colère", "Злые", "Злі"],
    Soft: ["柔和", "柔和", "Soft", "Sanft", "Doux", "Мягкие", "М'які"],

    // Eyes
    Closed: ["闭眼", "閉眼", "Closed", "Geschlossen", "Fermés", "Закрыты", "Закриті"],
    Dazed: ["恍惚", "恍惚", "Dazed", "Benommen", "Hébété", "Ошеломлён", "Ошеломлений"],
    Shy: ["害羞", "害羞", "Shy", "Schüchtern", "Timide", "Скромный", "Скромний"],
    Sad: ["悲伤", "悲傷", "Sad", "Traurig", "Triste", "Грустный", "Сумний"],
    Horny: ["发情", "發情", "Horny", "Erregt", "Excité", "Возбуждён", "Збуджений"],
    Lewd: ["淫荡", "淫蕩", "Lewd", "Lüstern", "Lubrique", "Пошлый", "Розпусний"],
    VeryLewd: ["极度淫荡", "極度淫蕩", "Very Lewd", "Sehr lüstern", "Très lubrique", "Очень пошлый", "Дуже розпусний"],
    Heart: ["爱心眼", "愛心眼", "Heart", "Herz", "Cœur", "Сердечки", "Сердечка"],
    HeartPink: ["粉色爱心", "粉色愛心", "Pink Heart", "Rosa Herz", "Cœur rose", "Розовые сердечки", "Рожеві сердечка"],
    LewdHeart: ["淫心", "淫心", "Lewd Heart", "Lüsternes Herz", "Cœur lubrique", "Пошлое сердечко", "Розпусне сердечко"],
    LewdHeartPink: ["粉淫心", "粉淫心", "Pink Lewd Heart", "Rosa lüsternes Herz", "Cœur lubrique rose", "Розовое пошлое сердечко", "Рожеве розпусне сердечко"],
    Dizzy: ["眼花", "眼花", "Dizzy", "Schwindelig", "Étourdi", "Головокружение", "Запаморочення"],
    Daydream: ["发呆", "發呆", "Daydream", "Verträumt", "Rêveur", "Мечтательный", "Мрійливий"],
    ShylyHappy: ["害羞开心", "害羞開心", "Shyly Happy", "Schüchtern fröhlich", "Timidement heureux", "Застенчиво радостный", "Сором'язливо радий"],
    Surprised: ["惊讶", "驚訝", "Surprised", "Überrascht", "Surpris", "Удивлён", "Здивований"],
    Scared: ["惊恐", "驚恐", "Scared", "Verängstigt", "Effrayé", "Испуган", "Переляканий"],

    // Mouth
    Frown: ["皱眉", "皺眉", "Frown", "Stirnrunzeln", "Froncé", "Нахмурен", "Нахмурений"],
    Pained: ["痛苦", "痛苦", "Pained", "Schmerzhaft", "Souffrant", "Страдальческий", "Страждальний"],
    HalfOpen: ["半张", "半張", "Half Open", "Halb offen", "Entrouverte", "Приоткрыт", "Привідкритий"],
    Open: ["张开", "張開", "Open", "Offen", "Ouverte", "Открыт", "Відкритий"],
    Ahegao: ["阿黑颜", "阿黑顏", "Ahegao", "Ahegao", "Ahegao", "Ахегао", "Ахегао"],
    Moan: ["呻吟", "呻吟", "Moan", "Stöhnen", "Gémissant", "Стонущий", "Стогнучий"],
    TonguePinch: ["咬舌", "咬舌", "Tongue Pinch", "Zunge eingeklemmt", "Langue pincée", "Прикусан язык", "Прикутий язик"],
    LipBite: ["咬唇", "咬唇", "Lip Bite", "Lippe beißen", "Lèvre mordue", "Прикуса губ", "Прикута губа"],
    Happy: ["开心", "開心", "Happy", "Fröhlich", "Heureux", "Радостный", "Радісний"],
    Devious: ["狡黠", "狡黠", "Devious", "Verschlagen", "Malicieux", "Хитрый", "Хитрий"],
    Laughing: ["大笑", "大笑", "Laughing", "Lachend", "Riant", "Смеющийся", "Сміється"],
    Grin: ["咧嘴笑", "咧嘴笑", "Grin", "Grinsen", "Sourire large", "Ухмылка", "Посмішка"],
    Smirk: ["假笑", "假笑", "Smirk", "Schmunzeln", "Sourire narquois", "Самодовольная ухмылка", "Самовдоволена посмішка"],
    Pout: ["嘟嘴", "嘟嘴", "Pout", "Schmollen", "Moue", "Надутые губы", "Надуті губи"],

    // Blush
    Low: ["微红", "微紅", "Low", "Leicht", "Léger", "Легкий румянец", "Легкий рум'янець"],
    Medium: ["中红", "中紅", "Medium", "Mittel", "Moyen", "Средний румянец", "Середній рум'янець"],
    High: ["通红", "通紅", "High", "Stark", "Fort", "Сильный румянец", "Сильний рум'янець"],
    VeryHigh: ["很红", "很紅", "Very High", "Sehr stark", "Très fort", "Очень сильный румянец", "Дуже сильний рум'янець"],
    Extreme: ["爆红", "爆紅", "Extreme", "Extrem", "Extrême", "Экстремальный румянец", "Екстремальний рум'янець"],
    ShortBreath: ["呼吸急促", "呼吸急促", "Short Breath", "Kurzer Atem", "Souffle court", "Учащённое дыхание", "Учащенне дихання"],

    // Emoticon
    Afk: ["离开", "離開", "AFK", "Abwesend", "Absent", "Отошёл", "Відійшов"],
    Brb: ["马上回来", "馬上回來", "BRB", "Gleich zurück", "De retour", "Скоро вернусь", "Скоро повернуся"],
    SOS: ["求救", "求救", "SOS", "SOS", "SOS", "SOS", "SOS"],
    Whisper: ["私语", "私語", "Whisper", "Flüstern", "Chuchoter", "Шёпот", "Шепіт"],
    Sleep: ["睡觉", "睡覺", "Sleep", "Schlafen", "Dormir", "Сон", "Сон"],
    Hearts: ["爱心", "愛心", "Hearts", "Herzen", "Cœurs", "Сердечки", "Сердечка"],
    Tear: ["泪滴", "淚滴", "Tear", "Träne", "Larme", "Слеза", "Сльоза"],
    Hearing: ["聆听", "聆聽", "Listening", "Zuhören", "À l'écoute", "Слушает", "Слухає"],
    Confusion: ["困惑", "困惑", "Confused", "Verwirrt", "Confus", "Смущён", "Збентежений"],
    Exclamation: ["惊叹", "驚嘆", "Exclamation", "Ausruf", "Exclamation", "Восклицание", "Вигук"],
    Annoyed: ["恼火", "惱火", "Annoyed", "Genervt", "Agacé", "Раздражён", "Роздратований"],
    Read: ["阅读", "閱讀", "Reading", "Lesen", "Lecture", "Чтение", "Читання"],
    RaisedHand: ["举手", "舉手", "Raised Hand", "Hand gehoben", "Main levée", "Поднятая рука", "Піднята рука"],
    Spectator: ["围观", "圍觀", "Spectating", "Zuschauen", "Spectateur", "Наблюдает", "Спостерігає"],
    ThumbsDown: ["差评", "差評", "Thumbs Down", "Daumen runter", "Pouce en bas", "Палец вниз", "Палець вниз"],
    ThumbsUp: ["点赞", "點讚", "Thumbs Up", "Daumen hoch", "Pouce en haut", "Палец вверх", "Палець вгору"],
    LoveRope: ["爱·绳", "愛·繩", "Love Rope", "Liebesseil", "Corde d'amour", "Верёвка любви", "Мотузка кохання"],
    LoveGag: ["爱·塞", "愛·塞", "Love Gag", "Liebesknebel", "Bâillon d'amour", "Кляп любви", "Кляп кохання"],
    LoveLock: ["爱·锁", "愛·鎖", "Love Lock", "Liebesschloss", "Cadenas d'amour", "Замок любви", "Замок кохання"],
    Wardrobe: ["衣柜", "衣櫃", "Wardrobe", "Kleiderschrank", "Garde-robe", "Гардероб", "Гардероб"],
    Gaming: ["游戏", "遊戲", "Gaming", "Spielen", "Jouer", "Игры", "Ігри"],
    Work: ["工作", "工作", "Work", "Arbeiten", "Travailler", "Работа", "Робота"],
    Shopping: ["购物", "購物", "Shopping", "Einkaufen", "Shopping", "Покупки", "Покупки"],
    Coffee: ["咖啡", "咖啡", "Coffee", "Kaffee", "Café", "Кофе", "Кава"],
    Fork: ["用餐", "用餐", "Dining", "Essen", "Repas", "Еда", "Їжа"],
    Music: ["音乐", "音樂", "Music", "Musik", "Musique", "Музыка", "Музика"],
    Car: ["汽车", "汽車", "Car", "Auto", "Voiture", "Машина", "Машина"],
    Hanger: ["衣架", "衣架", "Hanger", "Kleiderbügel", "Cintre", "Вешалка", "Вішалка"],
    Call: ["通话", "通話", "Call", "Anruf", "Appel", "Звонок", "Дзвінок"],
    Lightbulb: ["灵感", "靈感", "Idea", "Idee", "Idée", "Идея", "Ідея"],
    Warning: ["警告", "警告", "Warning", "Warnung", "Avertissement", "Предупреждение", "Попередження"],
    BrokenHeart: ["心碎", "心碎", "Broken Heart", "Herzschmerz", "Cœur brisé", "Разбитое сердце", "Розбите серце"],
    Drawing: ["绘画", "繪畫", "Drawing", "Zeichnen", "Dessin", "Рисование", "Малювання"],
    Coding: ["编程", "編程", "Coding", "Programmieren", "Programmation", "Программирование", "Програмування"],
    TV: ["电视", "電視", "TV", "Fernsehen", "TV", "ТВ", "ТБ"],
    Bathing: ["洗浴", "洗浴", "Bathing", "Baden", "Bain", "Купание", "Купання"]
};

const LANGUAGE_INDEX = Object.fromEntries(LANGUAGES.map((language, index) => [language, index]));

/** 未收录的新 token 转成可读英文，避免新增表情直接显示原始驼峰串或丢项 */
function humanizeToken(token) {
    return String(token ?? "")
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .trim() || String(token ?? "");
}

/** 单个表情/气泡值的本地化显示名 */
export function expressionValueLabel(value, language) {
    const row = LABELS[value];
    if (!row) return humanizeToken(value);
    const index = LANGUAGE_INDEX[getLanguage(language)] ?? LANGUAGE_INDEX.EN;
    return row[index] || row[LANGUAGE_INDEX.EN];
}

/** BC 原生表情图标路径：Icons/Expressions/<组>/<值>.png（缺失时由文字兜底） */
export function expressionIconPath(group, value) {
    if (!group || !value) return null;
    return `Icons/Expressions/${encodeURIComponent(group)}/${encodeURIComponent(value)}.png`;
}
