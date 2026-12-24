// /api/lang.js — يقدّم صفحة غيمة نفسها لمسارات اللغات /ar /en /fr
// مع canonical وog:url وعنوان ووصف بلغة المسار في HTML الخام،
// حتى لا يعاملها Google كنسخ مكررة من الجذر. الجذر لا يمر من هنا.
const META = {
  ar: {
    dir: "rtl",
    loc: "ar_AR",
    title: "غيمة للدعم النفسي | Ghayma — Free Mental Health Support & Safe Space",
    desc: "موقع غيمة للدعم النفسي: مساحة أمان ودعم نفسي مجاني لمن يحتاج دعمًا نفسيًا أو يشعر بالوحدة أو التعب النفسي — تهدئة القلق ونوبات الهلع، تمارين تنفس، أصوات طبيعة، سجل مزاج وعلاج بالكتابة."
  },
  en: {
    dir: "ltr",
    loc: "en_US",
    title: "Ghayma — Free Mental Health Support & Safe Space",
    desc: "Ghayma (Cloud): free mental health support in a safe space for mental health if you feel lonely, anxious or overwhelmed — anxiety help, depression support, panic attack help, guided breathing, nature sounds, a mood tracker and journaling for mental health."
  },
  fr: {
    dir: "ltr",
    loc: "fr_FR",
    title: "Nuage — Espace sûr et gratuit de soutien psychologique",
    desc: "Nuage (Ghayma) est un espace sûr et gratuit de soutien psychologique si vous vous sentez seul, anxieux ou débordé : respiration guidée, ancrage, sons de la nature, suivi de l'humeur et journal."
  }
};

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function transform(html, lang) {
  const m = META[lang];
  const url = "https://saving-a-life.space/" + lang;
  let out = html;
  out = out.replace(/<html lang="[^"]*" dir="[^"]*">/, `<html lang="${lang}" dir="${m.dir}">`);
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(m.title)}</title>`);
  out = out.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(m.desc)}$2`);
  out = out.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  out = out.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(m.title)}$2`);
  out = out.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(m.desc)}$2`);
  out = out.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`);
  out = out.replace(/(<meta property="og:locale" content=")[^"]*(")/, `$1${m.loc}$2`);
  out = out.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(m.title)}$2`);
  out = out.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(m.desc)}$2`);
  out = out.replace(/(<meta http-equiv="content-language" content=")[^"]*(")/, `$1${lang}$2`);
  return out;
}

module.exports = async (req, res) => {
  const lang = (req.query && META[req.query.lang]) ? req.query.lang : "ar";
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host || "saving-a-life.space";
    const proto = req.headers["x-forwarded-proto"] || "https";
    const r = await fetch(`${proto}://${host}/index.html`, { headers: { "user-agent": "ghayma-lang" } });
    if (!r.ok) throw new Error("index fetch " + r.status);
    const html = await r.text();
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
    res.status(200).send(transform(html, lang));
  } catch (e) {
    res.setHeader("Location", "/index.html");
    res.status(302).end();
  }
};
module.exports.transform = transform;
