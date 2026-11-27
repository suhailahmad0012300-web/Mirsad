(function (root) {
  "use strict";

  var MESSAGE_RULES = [
    {
      id: "secrets",
      group: "sensitive-request",
      weight: 3,
      label: "طلب كلمة مرور أو رمز تحقق",
      patterns: [
        /(?:كلمة\s*المرور|كلمه\s*المرور|كلمة\s*السر|رمز\s*(?:التحقق|التأكيد|التفعيل)|رمز\s*otp|رمز\s*الدخول).{0,55}(?:أرسل|ارسل|شارك|زودنا|أدخل|ادخل|أرسل(?:ه|ي|ه)?|لا\s*تشارك)/i,
        /(?:أرسل|ارسل|شارك|زودنا).{0,40}(?:كلمة\s*المرور|كلمة\s*السر|رمز\s*(?:التحقق|التأكيد|التفعيل)|otp)/i,
        /\b(?:send|share|provide)\b.{0,35}\b(?:password|passcode|verification code|one.time code|otp)\b/i,
        /\b(?:password|verification code|one.time code|otp)\b.{0,35}\b(?:send|share|provide|reply)\b/i
      ]
    },
    {
      id: "urgency",
      group: "pressure",
      weight: 2,
      label: "لغة استعجال أو تهديد بعواقب فورية",
      patterns: [
        /(?:عاجل|فور[اً]|حالاً|الآن|خلال\s*\d+\s*(?:دقيقة|ساعة)|آخر\s*فرصة|سيتم\s*(?:إيقاف|تعليق|إغلاق)|تجنباً?\s*لإيقاف|لن\s*تتمكن|ينتهي\s*اليوم)/i,
        /\b(?:urgent|immediately|act now|within \d+ (?:minutes?|hours?)|last chance|account (?:will be )?suspended|expires today)\b/i
      ]
    },
    {
      id: "prize",
      group: "unrealistic-offer",
      weight: 3,
      label: "جائزة أو عرض غير متوقع",
      patterns: [
        /(?:مبروك|تهانينا).{0,45}(?:فزت|ربحت|جائزة|سحب|هدية)|(?:فزت|ربحت).{0,35}(?:جائزة|مبلغ|هاتف|هدية|سحب)|جائزة\s*(?:كبرى|نقدية)/i,
        /\b(?:you(?:'ve| have) won|winner|claim your prize|free (?:gift|phone|reward)|unexpected reward)\b/i
      ]
    },
    {
      id: "payment",
      group: "advance-payment",
      weight: 3,
      label: "طلب دفع مبلغ أو رسوم مقدماً",
      patterns: [
        /(?:ادفع|دفع|تحويل|حوّل|حول|رسوم|مبلغ).{0,50}(?:مقدماً|مقدما|لفك|لاستلام|للتوصيل|للتفعيل|لتأكيد|قبل\s*(?:استلام|تفعيل)|بطاقة\s*(?:هدايا|بنكية))/i,
        /(?:ادفع|حوّل|حول|أرسل).{0,35}(?:ريال|دولار|دينار|رسوم|مبلغ)/i,
        /\b(?:pay|payment|transfer|fee).{0,45}\b(?:upfront|in advance|to release|to receive|to claim|gift card)\b/i,
        /\b(?:pay|transfer|send)\b.{0,35}\b(?:fee|money|funds|gift card)\b/i
      ]
    },
    {
      id: "short-link",
      group: "link-obfuscation",
      weight: 2,
      label: "وجود رابط مختصر قد يخفي وجهته",
      patterns: [
        /https?:\/\/(?:bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly|shorturl\.at|rb\.gy|ow\.ly|buff\.ly|rebrand\.ly|lnkd\.in)\//i
      ]
    },
    {
      id: "impersonation",
      group: "identity-claim",
      weight: 2,
      label: "ادعاء الانتساب إلى جهة موثوقة مع طلب إجراء حساس",
      patterns: [
        /(?:البنك|المصرف|الدعم الفني|شركة الشحن|وزارة|المنصة|الحساب الرسمي|خدمة العملاء|مؤسسة حكومية).{0,80}(?:تحديث|تأكيد|تحقق|أرسل|ادخل|أدخل|بيانات|رابط|موقوف|معلق)/i,
        /(?:تحديث|تأكيد|تحقق).{0,50}(?:حسابك|بياناتك).{0,45}(?:البنك|المصرف|الحساب الرسمي|خدمة العملاء)/i,
        /\b(?:bank|support team|delivery company|government agency|official account)\b.{0,65}\b(?:verify|update|confirm|suspended|click|details)\b/i
      ]
    },
    {
      id: "personal-data",
      group: "personal-information",
      weight: 2,
      label: "طلب بيانات شخصية أو مالية حساسة",
      patterns: [
        /(?:رقم\s*(?:الهوية|البطاقة|الحساب|البطاقة البنكية)|بياناتك الشخصية|معلوماتك الشخصية|رقم\s*بطاقتك).{0,45}(?:أرسل|ارسل|أدخل|ادخل|شارك|أكد|أكدها|حدّث|حدث)/i,
        /(?:أرسل|ارسل|شارك|أدخل|ادخل|أفصح).{0,45}(?:رقم\s*(?:الهوية|البطاقة|الحساب)|بياناتك الشخصية|تفاصيل\s*بطاقتك)/i,
        /\b(?:send|share|enter|provide)\b.{0,40}\b(?:identity number|card details|personal information|bank details)\b/i
      ]
    }
  ];

  var URL_SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly",
    "shorturl.at", "rb.gy", "ow.ly", "buff.ly", "rebrand.ly", "lnkd.in"
  ];

  var KNOWN_DOMAINS = {
    amazon: ["amazon.com", "amazon.co.uk", "amazon.sa"],
    apple: ["apple.com"],
    microsoft: ["microsoft.com"],
    paypal: ["paypal.com"],
    google: ["google.com"]
  };

  function countGroups(indicators) {
    var groups = {};
    indicators.forEach(function (indicator) {
      groups[indicator.group] = true;
    });
    return Object.keys(groups).length;
  }

  function classifyRisk(score, groupCount) {
    if (score >= 7 && groupCount >= 3) {
      return { level: "high", label: "مخاطر مرتفعة" };
    }
    if (score >= 3 && groupCount >= 2) {
      return { level: "medium", label: "مخاطر متوسطة" };
    }
    return { level: "low", label: "مؤشرات منخفضة" };
  }

  function resultAdvice(level, type) {
    if (level === "high") {
      return type === "url"
        ? "لا تفتح الرابط ولا تدخل أي بيانات فيه. تحقق من الجهة عبر تطبيقها أو عنوانها الرسمي الذي تكتبه بنفسك."
        : "لا ترد ولا تستخدم الرابط أو معلومات الاتصال الواردة في الرسالة. تواصل مع الجهة من قناة رسمية مستقلة، وبلّغ عنها إن أمكن.";
    }
    if (level === "medium") {
      return type === "url"
        ? "توقف قبل المتابعة. راجع اسم النطاق حرفاً حرفاً، وافتح الموقع الرسمي بكتابته بنفسك بدلاً من استخدام الرابط."
        : "لا تشارك بيانات أو رموز تحقق. تحقق من الطلب لدى الجهة عبر رقم أو تطبيق موثوق تعرفه مسبقاً.";
    }
    return type === "url"
      ? "لم تظهر عدة مؤشرات مقلقة ضمن القواعد الحالية، لكن هذا لا يثبت أن الرابط آمن. تحقق من مصدره ولا تدخل معلومات حساسة دون داعٍ."
      : "لم تظهر عدة مؤشرات مقلقة ضمن القواعد الحالية، لكن ذلك لا يثبت أن الرسالة سليمة. تحقق من المرسل مستقلاً ولا تشارك بيانات حساسة.";
  }

  function analyzeMessage(value) {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error("أدخل نص الرسالة أولاً.");
    }
    var text = value.trim();
    if (text.length > 5000) {
      throw new Error("يجب ألا يتجاوز نص الرسالة 5000 حرف.");
    }

    var indicators = [];
    MESSAGE_RULES.forEach(function (rule) {
      if (rule.patterns.some(function (pattern) { return pattern.test(text); })) {
        indicators.push({ id: rule.id, group: rule.group, weight: rule.weight, label: rule.label });
      }
    });

    var score = indicators.reduce(function (total, indicator) {
      return total + indicator.weight;
    }, 0);
    var risk = classifyRisk(score, countGroups(indicators));

    return {
      type: "message",
      level: risk.level,
      label: risk.label,
      score: Math.min(score, 10),
      indicators: indicators,
      explanation: indicators.length
        ? "التصنيف ناتج عن جمع إشارات من فئات مختلفة. ارتفاع المستوى يتطلب تكرار مؤشرات مستقلة؛ إشارة منفردة لا تكفي للحكم على الرسالة."
        : "لم ترصد القواعد الحالية مؤشرات واضحة في النص. هذا فحص أولي لا يستطيع التأكد من هوية المرسل أو سياق الرسالة.",
      advice: resultAdvice(risk.level, "message")
    };
  }

  function analyzeUrl(value) {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error("أدخل الرابط أولاً.");
    }
    var text = value.trim();
    if (text.length > 2048) {
      throw new Error("يجب ألا يتجاوز الرابط 2048 حرفاً.");
    }
    if (/\s/.test(text)) {
      throw new Error("أزل المسافات من الرابط ثم حاول مجدداً.");
    }
    if (!/^https?:\/\//i.test(text)) {
      throw new Error("أدخل رابطاً يبدأ بـ https:// أو http://");
    }

    var parsed;
    try {
      parsed = new URL(text);
    } catch (error) {
      throw new Error("صيغة الرابط غير صالحة. راجع العنوان وحاول مجدداً.");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("يُقبل فقط رابط ويب يبدأ بـ http:// أو https://");
    }
    if (!parsed.hostname || parsed.hostname.indexOf(".") === -1 && parsed.hostname !== "localhost") {
      throw new Error("تعذر تحديد اسم نطاق صالح في الرابط.");
    }

    var host = parsed.hostname.toLowerCase();
    var indicators = [];

    function add(id, group, weight, label) {
      indicators.push({ id: id, group: group, weight: weight, label: label });
    }

    if (parsed.protocol === "http:") {
      add("no-https", "connection-security", 1, "الرابط لا يستخدم HTTPS؛ هذا وحده لا يثبت أنه احتيالي.");
    }
    if (parsed.username || parsed.password || /@/.test(text.slice(text.indexOf("://") + 3).split(/[/?#]/)[0])) {
      add("userinfo", "domain-deception", 4, "العنوان يحتوي على بيانات قبل علامة @ قد تخفي اسم النطاق الحقيقي.");
    }
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || /^\[[0-9a-f:]+\]$/i.test(host)) {
      add("ip-host", "unusual-host", 3, "المضيف عنوان IP بدلاً من اسم نطاق مألوف.");
    }
    if (URL_SHORTENERS.indexOf(host) !== -1) {
      add("shortener", "link-obfuscation", 2, "الرابط يستخدم خدمة اختصار؛ الوجهة النهائية غير ظاهرة في العنوان.");
    }
    if ((host.match(/\./g) || []).length >= 4) {
      add("many-subdomains", "unusual-host", 2, "اسم النطاق يحتوي على مستويات فرعية عديدة؛ تحقق من النطاق الأساسي.");
    }
    if (/xn--/i.test(host) || /[^\x00-\x7F]/.test(text)) {
      add("encoded-host", "encoding", 3, "العنوان يستخدم أحرفاً غير لاتينية أو تمثيلاً دولياً قد يصعّب تمييز اسم النطاق.");
    }
    if (/%(?:2e|2f|5c|40|00)/i.test(text)) {
      add("encoded-characters", "encoding", 2, "ظهرت محارف مرمّزة قد تغيّر طريقة قراءة جزء من العنوان.");
    }

    Object.keys(KNOWN_DOMAINS).forEach(function (brand) {
      if (host.indexOf(brand) === -1) {
        return;
      }
      var isKnownDomain = KNOWN_DOMAINS[brand].some(function (domain) {
        return host === domain || host.endsWith("." + domain);
      });
      if (!isKnownDomain) {
        add("brand-in-domain", "domain-deception", 3, "اسم جهة معروفة يظهر داخل نطاق لا يطابق نطاقها الرسمي المعروف.");
      }
    });

    if (/(?:login|signin|verify|account|password|تسجيل-الدخول|تحقق|تأكيد-الحساب)/i.test(parsed.pathname)) {
      add("sensitive-path", "sensitive-destination", 1, "مسار الرابط يشير إلى تسجيل دخول أو تحقق؛ افحص الجهة قبل إدخال أي بيانات.");
    }
    if (text.length > 180) {
      add("long-url", "unusual-structure", 1, "العنوان طويل بشكل ملحوظ؛ راجع أجزائه قبل المتابعة.");
    }

    var score = indicators.reduce(function (total, indicator) {
      return total + indicator.weight;
    }, 0);
    var risk = classifyRisk(score, countGroups(indicators));

    return {
      type: "url",
      level: risk.level,
      label: risk.label,
      score: Math.min(score, 10),
      indicators: indicators,
      explanation: indicators.length
        ? "فحصنا صيغة العنوان واسم المضيف الظاهر فقط. تجميع مؤشرات مستقلة يرفع مستوى التنبيه؛ لم نتصل بالموقع ولم نتحقق من محتواه أو سمعته."
        : "لم ترصد القواعد الحالية إشارات واضحة في بنية العنوان. لم نتصل بالموقع، لذلك لا يمكن لهذا الفحص إثبات سلامته أو وجهته الفعلية.",
      advice: resultAdvice(risk.level, "url")
    };
  }

  var analyzer = {
    analyzeMessage: analyzeMessage,
    analyzeUrl: analyzeUrl
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = analyzer;
  }
  if (root) {
    root.MirsadAnalyzer = analyzer;
  }
}(typeof window !== "undefined" ? window : null));
