#!/usr/bin/env python3
"""
AI Times Mongolia - Autonomous AI News Aggregator & Editorial Pipeline (2026)
-----------------------------------------------------------------------------
1. Aggregates breaking AI & Robotics stories from verified primary RSS/Atom feeds.
2. Fetches the FULL primary article body (>= 600 chars) — refuses to hallucinate
   articles from 1-line RSS headlines or opaque Google News redirect stubs.
3. Runs a 2-pass Gemini (gemini-3.8-flash) translation & editorial pipeline
   powered by Tom's 24-book Mongolian translation rules + src/data/ai-termbase.json:
   - Pass 1: Relevance check + fact-accurate draft with inline <a href> links.
   - Pass 2: 24-book Mongolian syntax polish (verb-driven, no passive -гд,
     no wooden «нь ... юм/ажээ/билээ», no invented «шинжээчид үзэж байна» filler).
4. Checks FULL Mongolian text (title, subtitle, summary, caption, content) against
   utga.guru/api/spell (mn-spell) and fixes flagged Mongolian typos via Gemini.
5. Generates authentic 16:9 documentary editorial photojournalism via BFL FLUX.
6. Validates with node scripts/guard.mjs.
"""

import os
import re
import sys
import html as html_lib
import json
import time
import shutil
import hashlib
import subprocess
import urllib.request
import urllib.parse
from datetime import datetime, timezone, timedelta
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARTICLES_FILE = os.path.join(PROJECT_DIR, 'src', 'data', 'articles.json')
TERMBASE_FILE = os.path.join(PROJECT_DIR, 'src', 'data', 'ai-termbase.json')
IMAGES_DIR = os.path.join(PROJECT_DIR, 'public', 'images', 'articles')

ATOM_NS = '{http://www.w3.org/2005/Atom}'

FEEDS = [
    {
        'name': 'IKON.MN Технологи',
        'url': 'https://ikon.mn/rss',
        'default_category': 'mongolia'
    },
    {
        'name': 'OpenAI',
        'url': 'https://openai.com/news/rss.xml',
        'default_category': 'tech'
    },
    {
        'name': 'Google AI Blog',
        'url': 'https://blog.google/innovation-and-ai/rss/',
        'default_category': 'tech'
    },
    {
        'name': 'AI Times Korea',
        'url': 'https://www.aitimes.com/rss/allArticle.xml',
        'default_category': 'industry'
    },
    {
        'name': 'The Robot Report',
        'url': 'https://www.therobotreport.com/feed/',
        'default_category': 'robotics'
    },
    {
        'name': 'IEEE Spectrum Robotics',
        'url': 'https://spectrum.ieee.org/feeds/topic/robotics.rss',
        'default_category': 'robotics'
    },
    {
        'name': 'The Verge AI',
        'url': 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
        'default_category': 'industry'
    },
    {
        'name': 'WIRED AI',
        'url': 'https://www.wired.com/feed/tag/ai/latest/rss',
        'default_category': 'law'
    },
    {
        'name': 'Hugging Face Blog',
        'url': 'https://huggingface.co/blog/feed.xml',
        'default_category': 'tech'
    },
    {
        'name': 'MIT Technology Review',
        'url': 'https://www.technologyreview.com/feed/',
        'default_category': 'opinion'
    }
]

USER_AGENT = (
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) '
    'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
)


def load_api_keys():
    """Load keys from environment or ~/Desktop/API KEYS/shared.env."""
    keys = {
        'GEMINI_API_KEY': os.environ.get('GEMINI_API_KEY', ''),
        'BFL_API_KEY': os.environ.get('BFL_API_KEY', ''),
        'MN_SPELL_KEY': os.environ.get('MN_SPELL_KEY', '')
    }

    env_path = os.path.expanduser('~/Desktop/API KEYS/shared.env')
    if os.path.exists(env_path):
        try:
            with open(env_path, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith('#') or '=' not in line:
                        continue
                    k, v = line.split('=', 1)
                    k = k.strip()
                    v = v.strip().strip('"').strip("'")
                    if k in keys and not keys[k]:
                        keys[k] = v
        except Exception as e:
            print(f"Notice loading shared.env: {e}", flush=True)

    return keys


def load_termbase_prompt_block(category='tech'):
    """Format src/data/ai-termbase.json into a compact prompt instruction block."""
    if not os.path.exists(TERMBASE_FILE):
        return ""
    try:
        with open(TERMBASE_FILE, 'r', encoding='utf-8') as f:
            tb = json.load(f)
        lines = ["БАТАЛСАН AI НЭР ТОМЬЁОНЫ САН:"]
        for item in tb.get('approvedTerms', []):
            lines.append(f"- {item['en']} -> «{item['mn']}» ({item.get('note', '')})")
        lines.append("\n24 НОМЫН ӨГҮҮЛБЭР ЗҮЙН ДҮРЭМ:")
        for rule in tb.get('syntaxRules', []):
            lines.append(f"- {rule}")
        if tb.get('journalismStyleRules'):
            lines.append("\nМОНГОЛЫН ШИЛДЭГ 13 СЭТГҮҮЛЧИЙН БИЧЛЭГИЙН ХЭВ МАЯГ (baabar.mn 5,362 нийтлэлийн дэг):")
            for srule in tb.get('journalismStyleRules', []):
                lines.append(f"- {srule}")
        voices = tb.get('sectionVoices', {})
        if category in voices:
            lines.append(f"\nЭНЭ БУЛАНГИЙН ({category}) СЭТГҮҮЛЧИЙН ӨНГӨ:\n- {voices[category]}")
        return "\n".join(lines)
    except Exception as e:
        print(f"Notice loading ai-termbase.json: {e}", flush=True)
        return ""


def clean_html(raw_html):
    if not raw_html:
        return ""
    clean = re.sub(r'<[^<]+?>', ' ', raw_html)
    clean = html_lib.unescape(clean)
    clean = re.sub(r'\s+', ' ', clean)
    return clean.strip()


def clean_headline(title):
    title = clean_html(title)
    title = re.sub(r'\s*[-|–—]\s*([A-Za-z0-9\s.]+)\s*$', '', title)
    return title.strip()


def create_slug(title):
    slug = title.lower()
    slug = re.sub(r'[^a-z0-9\s-]', '', slug)
    slug = re.sub(r'\s+', '-', slug).strip('-')
    if not slug:
        digest = hashlib.sha1(title.strip().lower().encode('utf-8')).hexdigest()[:10]
        slug = f"mn-ai-{digest}"
    return slug[:70]


OFFTOPIC_PATTERNS = [
    r'\bai-?92\b', r'\bai-?95\b', r'аи-?92', r'аи-?95',
    r'\bgasoline\b', r'\bpetrol\b', r'\bdiesel\b', r'\bfuel orders?\b', r'\btonnes of fuel\b',
    r'шатахуун', r'бензин', r'дизель\s+түлш', r'түлш\s+импорт',
    r'\bhunted in mongolia\b', r'\bfluorspar\b', r'\bmining rights\b', r'\binner mongolia\b'
]

MONGOLIA_SIGNAL_TERMS = [
    'mongolia', 'ulaanbaatar', 'монгол', 'улаанбаатар', 'цхххя', 'mddic',
    'chimege', 'чимэгэ', 'egune', 'эгүнэ', 'bolorsoft', 'болорсофт', 'and global'
]

AI_SIGNAL_TERMS = [
    'artificial intelligence', 'generative ai', 'machine learning', 'deep learning',
    'llm', 'large language model', 'data center', 'datacenter', 'robot', 'humanoid',
    'chimege', 'egune', 'bolorsoft', 'neural', 'openai', 'anthropic', 'gemini',
    'deepseek', 'mistral', 'nvidia', 'agent', 'autonomy', 'autonomous',
    'хиймэл оюун', 'их хэлний загвар', 'дата төв', 'робот', 'нейрон', 'агент'
]


def is_candidate_pre_filtered(item):
    """Reject off-topic noise early before fetching full HTML."""
    text = f"{item.get('clean_title', '')} {item.get('desc', '')}".lower()
    for pat in OFFTOPIC_PATTERNS:
        if re.search(pat, text):
            return True, f"matched offtopic pattern {pat}"

    now_utc = datetime.now(timezone.utc)
    pub_dt = item.get('pub_dt')
    if pub_dt is not None:
        if pub_dt.tzinfo is None:
            pub_dt = pub_dt.replace(tzinfo=timezone.utc)
        max_age = 14 if item.get('default_category') == 'mongolia' else 5
        if (now_utc - pub_dt).days > max_age:
            return True, f"story older than {max_age}d ({pub_dt.date()})"

    if item.get('default_category') == 'mongolia':
        if not any(term in text for term in MONGOLIA_SIGNAL_TERMS):
            return True, "mongolia feed story lacks explicit domestic signal"
        if not (any(term in text for term in AI_SIGNAL_TERMS) or re.search(r'\bai\b', text)):
            return True, "mongolia feed story lacks explicit AI/tech signal"
    else:
        if not (any(term in text for term in AI_SIGNAL_TERMS) or re.search(r'\bai\b', text)):
            return True, "story lacks explicit AI/robotics signal"

    return False, ""


def parse_pub_date(raw_date):
    if not raw_date:
        return datetime.now(timezone.utc)
    raw_date = raw_date.strip()
    try:
        dt = parsedate_to_datetime(raw_date)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        pass
    try:
        iso = raw_date.replace('Z', '+00:00')
        dt = datetime.fromisoformat(iso)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        return datetime.now(timezone.utc)


def fetch_feed_items():
    """Fetch items from both RSS 2.0 (<item>) and Atom (<entry>) primary feeds."""
    feed_results = {}
    seen_links = set()

    for feed in FEEDS:
        feed_name = feed['name']
        feed_results[feed_name] = []
        req = urllib.request.Request(feed['url'], headers={'User-Agent': USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=14) as resp:
                content = resp.read()
                root = ET.fromstring(content)
                rss_items = root.findall('.//item')
                atom_entries = root.findall(f'.//{ATOM_NS}entry')

                entries = rss_items[:15] if rss_items else atom_entries[:15]
                for entry in entries:
                    is_atom = (not rss_items)
                    if is_atom:
                        t_el = entry.find(f'{ATOM_NS}title')
                        p_el = entry.find(f'{ATOM_NS}published')
                        if p_el is None:
                            p_el = entry.find(f'{ATOM_NS}updated')
                        d_el = entry.find(f'{ATOM_NS}summary')
                        if d_el is None:
                            d_el = entry.find(f'{ATOM_NS}content')
                        link = ""
                        for lk in entry.findall(f'{ATOM_NS}link'):
                            rel = lk.attrib.get('rel', 'alternate')
                            href = lk.attrib.get('href', '').strip()
                            if href and rel == 'alternate':
                                link = href
                                break
                            if href and not link:
                                link = href
                        source_name = feed_name
                    else:
                        t_el = entry.find('title')
                        lk_el = entry.find('link')
                        p_el = entry.find('pubDate')
                        s_el = entry.find('source')
                        d_el = entry.find('description')
                        link = (lk_el.text or '').strip() if lk_el is not None else ''
                        source_name = (s_el.text or '').strip() if s_el is not None and s_el.text else feed_name

                    if t_el is None or not t_el.text:
                        continue
                    if not link or 'news.google.com' in link or 'youtube.com' in link or 'youtu.be' in link:
                        continue
                    if link in seen_links:
                        continue
                    seen_links.add(link)

                    raw_title = t_el.text
                    clean_title = clean_headline(raw_title)
                    dt = parse_pub_date(p_el.text if p_el is not None else '')
                    desc_text = clean_html(d_el.text) if d_el is not None and d_el.text else ''

                    feed_results[feed_name].append({
                        'raw_title': raw_title,
                        'clean_title': clean_title,
                        'link': link,
                        'source': source_name,
                        'pub_dt': dt,
                        'desc': desc_text,
                        'feed_name': feed_name,
                        'default_category': feed.get('default_category', 'tech')
                    })
                feed_results[feed_name].sort(key=lambda x: x['pub_dt'], reverse=True)
        except Exception as e:
            print(f"Error fetching {feed_name}: {e}", flush=True)

    return feed_results


def fetch_full_article_body(url, min_chars=600, max_chars=9000):
    """
    Fetch primary article HTML, strip boilerplate, and return (final_url, body_text, inline_links).
    Returns (None, '', []) if full article text (< min_chars) cannot be extracted.
    """
    if not url or 'news.google.com' in url or 'youtube.com' in url or 'youtu.be' in url:
        return None, '', []
    try:
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
        with urllib.request.urlopen(req, timeout=14) as resp:
            final_url = resp.geturl() or url
            raw_html = resp.read(700000).decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"  Could not fetch source HTML ({url}): {e}", flush=True)
        return None, '', []

    if 'news.google.com' in final_url:
        return None, '', []

    # Prefer <article> or <main> region when present
    region_match = (
        re.search(r'<article\b[^>]*>(.*?)</article>', raw_html, flags=re.S | re.I)
        or re.search(r'<main\b[^>]*>(.*?)</main>', raw_html, flags=re.S | re.I)
    )
    scope_html = region_match.group(1) if region_match else raw_html
    scope_html = re.sub(
        r'<(script|style|noscript|svg|nav|footer|header|aside|form|button)[^>]*>.*?</\1>',
        ' ',
        scope_html,
        flags=re.S | re.I
    )

    # Extract useful external/primary links mentioned in the article body
    found_links = []
    seen_u = set()
    for href, anchor in re.findall(r'<a[^>]+href=[\'"](https?://[^\'"]+)[\'"][^>]*>(.*?)</a>', scope_html, flags=re.S | re.I):
        href = href.split('#')[0].strip()
        if any(bad in href.lower() for bad in ('youtube.com', 'youtu.be', 'news.google.com', 'facebook.com/sharer', 'twitter.com/intent', 'linkedin.com/share')):
            continue
        anc_txt = clean_html(anchor)
        if len(anc_txt) >= 3 and href not in seen_u:
            seen_u.add(href)
            found_links.append(f"{anc_txt}: {href}")
            if len(found_links) >= 12:
                break

    paragraphs = []
    for p_raw in re.findall(r'<(?:p|h2|h3|li)\b[^>]*>(.*?)</(?:p|h2|h3|li)>', scope_html, flags=re.S | re.I):
        txt = clean_html(p_raw)
        if len(txt) < 40:
            continue
        if any(noise in txt.lower() for noise in ('cookie policy', 'all rights reserved', 'sign up for our newsletter', 'privacy policy')):
            continue
        paragraphs.append(txt)

    body_text = "\n\n".join(paragraphs).strip()
    if len(body_text) < min_chars:
        return None, '', []

    return final_url, body_text[:max_chars], found_links


def call_gemini_json(gemini_key, system_prompt, user_msg, temperature=0.25):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key={gemini_key}"
    payload = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"parts": [{"text": user_msg}]}],
        "generationConfig": {
            "response_mime_type": "application/json",
            "temperature": temperature
        }
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        res_data = json.loads(resp.read().decode("utf-8"))
        ans_text = res_data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(ans_text)


def generate_article_with_gemini(gemini_key, item, primary_url, body_text, inline_links, termbase_block):
    """
    2-Pass Mongolian Journalism Generator:
    Pass 1: Relevance check + fact-accurate Mongolian article from FULL primary source text.
    Pass 2: 24-book Mongolian translation & syntax polish pass.
    """
    default_cat = item.get('default_category', 'tech')
    mongolia_rule = ""
    if default_cat == 'mongolia':
        mongolia_rule = (
            "\nАНХААР («МОНГОЛД» булангийн хатуу шүүлт): Энэ мэдээ ЗӨВХӨН Монгол Улс дотор болж буй "
            "хиймэл оюун, их хэлний загвар, дата төв, үүлэн технологи эсвэл монгол хөгжүүлэгч, компанийн "
            "хиймэл оюуны бүтээлийн тухай байвал л is_relevant=true болгоно. Бусад улс эсвэл AI-тай хамаагүй "
            "улс төр, эдийн засаг, түлш шатахууны мэдээ бол ЗААВАЛ is_relevant=false гэж буцаа!"
        )

    pass1_system = f"""Чи бол 'AI Mongolia' (ai.mongol.guru) технологийн сэтгүүлийн ахлах орчуулагч, редактор.
Өгөгдсөн анхдагч эх сурвалжийн БҮТЭН ТЕКСТИЙГ уншаад, сэдвийн шалгуураар нягталж, баримтад 100% үнэнч монгол сэтгүүл зүйн нийтлэл бичээд JSON форматаар буцаа.

СЭДВИЙН ШҮҮЛТ (is_relevant):
- is_relevant: boolean. Хиймэл оюун (AI), их хэлний загвар, робот, дата төв, AI чип, AI хууль бодлоготой ЖИНХЭНЭЭРЭЭ холбоотой бол true. Хамаагүй бол false.
- reject_reason: string (is_relevant=false үед шалтгаан, true үед "").{mongolia_rule}

БАРИМТЫН ХАЛДАШГҮЙ ДҮРЭМ:
1. Эх бичвэрт дурдсан бүх тоо, хувь, үнэ, бенчмарк, хугацаа, хүний нэр, эшлэлийг нэг бүрчлэн үнэн зөв буулга.
2. Эх бичвэрт БАЙХГҮЙ «мэргэжилтнүүдийн үзэж байгаагаар», «шинжээчид онцолж байна», «судлаачдын тэмдэглэснээр», «шинэ эрин үе эхэллээ» гэх эзэнгүй хийсвэр өгүүлбэр ХЭЗЭЭ Ч БҮҮ ЗОХИО!
3. content дотор гол бүтээгдэхүүн, судалгаа, компанийн нэр дээр анхдагч эх сурвалжийн шууд холбоосыг (<a href="{primary_url}" target="_blank" rel="noopener noreferrer">...</a> болон доорх холбоосуудаас тохирохыг) дор хаяж 1-3 газар ЗААВАЛ шигтгэ. YouTube болон news.google.com холбоос хэзээ ч бүү оруул.
4. Агуулга дотор <img> эсвэл <figure> БҮҮ хий.

БҮТЭЦ БА ТЭМДЭГТИЙН ХЯЗГААР:
- title: 4-9 үг (дээд тал нь 70 тэмдэгт). Нэг гол үйл явдлыг хурц үйл үгээр илэрхийлсэн монгол сэтгүүл зүйн гарчиг.
- subtitle: Яг 1 бүтэн өгүүлбэр (дээд тал нь 130 тэмдэгт). Гарчгийг давтахгүй гол тоо эсвэл үр дагаврыг нэмнэ.
- summary: 2-3 өгүүлбэрээр хэн, юу хийв, ямар тоон үзүүлэлттэй вэ гэдгийг шууд хураангуйлна.
- content: HTML их бие. Эхний догол мөр <p class="lead"><strong>...</strong> ...</p>, араас нь утга агуулсан тодорхой баримттай 2-3 ширхэг <h3> дэд гарчиг, тус бүр 1-2 баримтат <p> догол мөртэй.
- category: 'mongolia', 'tech', 'robotics', 'law', 'industry', 'interview', 'opinion'-ийн аль тохирох нь.
- tags: 3-5 ширхэг оновчтой түлхүүр үг.
- image_prompt: 35mm documentary editorial photography in English, realistic cinematic lighting, authentic environment matching the story, photojournalism, no text, no infographics, no white background.
- image_caption: Зургийн тайлбар монголоор (1 богино өгүүлбэр).

{termbase_block}"""

    links_str = "\n".join(inline_links[:8]) if inline_links else primary_url
    pass1_user = (
        f"Эх сурвалж: {item['source']}\n"
        f"Анхдагч URL: {primary_url}\n"
        f"Эх гарчиг: {item['clean_title']}\n"
        f"Эх доторх холбоосууд:\n{links_str}\n\n"
        f"АНХДАГЧ ЭХ СУРВАЛЖИЙН БҮТЭН БИЧВЭР:\n{body_text}"
    )

    draft = call_gemini_json(gemini_key, pass1_system, pass1_user, temperature=0.25)
    if not draft.get('is_relevant', True):
        return draft

    # Pass 2: 24-book Mongolian editorial critique & syntax polish
    pass2_system = f"""Чи бол Б. Ринчен, Ц. Дамдинсүрэнгийн орчуулгын дэг болон 24 номын монгол найруулгын санд мэргэшсэн ерөнхий редактор.
Доорх монгол технологийн мэдээний нооргийг анхдагч эхтэй нь тулгаж, БАРИМТ БА <a href> ХОЛБООСЫГ ХӨНДӨЛГҮЙГЭЭР монгол найруулгыг дээд зэргээр цэвэрлэж ижил JSON бүтцээр буцаа.

ЗААВАЛ ЗАСАХ 7 ШАЛГУУР:
1. Үйл үг суурьтай болго: «сайжруулалтыг хийсэн», «нэмэгдүүлэлт үзүүлсэн» гэх «-лт, -ц»-ээр царцсан нэр үгийг задалж «сайжруулсан», «нэмсэн» гэж үйл үгээр бич.
2. Идэвхгүй «-гд» дагаврыг хал: «танилцуулагдлаа», «хөгжүүлэгдсэн» гэх махчлалыг эзэн биетэй идэвхтэй үйл үг болго («танилцууллаа», «хөгжүүлсэн»).
3. Модон төгсгөлийг цэвэрлэ: Өгүүлбэрийн төгсгөл дэх «нь ... юм», «байгаа ажээ», «болж байгаа билээ», «боломжийг олгож байна» гэсэн орчуулгын хэвийг бүрэн арилга.
4. Буруу махчлалыг устга: «хиймэл оюун ухаан» -> зөвхөн «хиймэл оюун»; локал/офлайн загварыг «орон нутгийн загвар» гэсэн байвал -> «төхөөрөмж дээрээ офлайн ажилладаг загвар»; «хэл дээр» -> «хэлээр»; «үндсэн дээр» -> «тулгуурлан».
5. Эхэд байхгүй «мэргэжилтнүүдийн үзэж байгаагаар», «шинжээчид онцолж байна», «шинэ эрин үе» гэх хийсвэр ус орсон бол шууд хас.
6. Тооны нэрийн ард олон тооны «-ууд/-үүд» дагавар залгасныг зас («3 загварууд» -> «3 загвар»).
7. title яг 4-9 үг (<= 70 тэмдэгт, үг дундуур таслахгүй бүтэн өгүүлбэр/нэрлэсэн гарчиг), subtitle яг 1 бүтэн өгүүлбэр (<= 130 тэмдэгт), content дотор <a href="{primary_url}" ...> холбоос хэвээр хадгалагдсан эсэхийг баталгаажуул.

{termbase_block}"""

    pass2_user = (
        f"АНХДАГЧ URL: {primary_url}\n"
        f"ЭХ БИЧВЭРИЙН ЭХЛЭЛ (тулгах зорилгоор):\n{body_text[:3000]}\n\n"
        f"ЗАСАХ МОНГОЛ НООРОГ JSON:\n{json.dumps(draft, ensure_ascii=False)}"
    )

    try:
        polished = call_gemini_json(gemini_key, pass2_system, pass2_user, temperature=0.15)
        polished['is_relevant'] = True
        return polished
    except Exception as e:
        print(f"  Notice: Pass 2 polish fallback to Pass 1 draft ({e})", flush=True)
        return draft


def check_spelling_remote(mn_spell_key, text):
    """Check full Mongolian text spelling via utga.guru/api/spell (fallback mn-spell.vercel.app)."""
    if not mn_spell_key or not text:
        return True, []
    plain = clean_html(text)
    endpoints = [
        "https://utga.guru/api/spell",
        "https://mn-spell.vercel.app/api/spell"
    ]
    for url in endpoints:
        req = urllib.request.Request(
            url,
            data=json.dumps({"text": plain}).encode("utf-8"),
            headers={"Content-Type": "application/json", "x-spell-key": mn_spell_key}
        )
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                flagged = []
                for item in data.get('results', []):
                    if not item.get('ok'):
                        w = item.get('word', '')
                        # Only flag Cyrillic words (ignore Latin brand tokens)
                        if re.search(r'[А-ЯӨҮЁа-яөүё]', w):
                            flagged.append({
                                'word': w,
                                'suggestions': item.get('suggestions', [])[:4]
                            })
                return True, flagged
        except Exception as e:
            print(f"Notice mn-spell ({url}): {e}", flush=True)
    return False, []


def fix_flagged_spelling_with_gemini(gemini_key, art_data, flagged_items):
    """Ask Gemini to fix genuine Mongolian spelling errors flagged by mn-spell in context."""
    if not flagged_items:
        return art_data
    system_prompt = (
        "Чи бол монгол зөв бичгийн дүрмийн хянагч. Доорх JSON нийтлэл дотор mn-spell шалгагчийн "
        "илрүүлсэн алдаатай үгсийг хам сэдвээр нь зөв бичгийн дүрмийн дагуу зас. "
        "Гадаад оноосон нэр, техникийн зөв товчлол болон <a href> HTML тагуудыг эвдэхгүйгээр "
        "зөвхөн жинхэнэ монгол үгийн үсгийн алдааг засаад ижил JSON бүтцээр буцаа."
    )
    user_msg = (
        f"mn-spell илрүүлсэн үгс ба санал:\n{json.dumps(flagged_items, ensure_ascii=False)}\n\n"
        f"ЗАСАХ JSON:\n{json.dumps(art_data, ensure_ascii=False)}"
    )
    try:
        fixed = call_gemini_json(gemini_key, system_prompt, user_msg, temperature=0.1)
        return fixed
    except Exception as e:
        print(f"  Notice: spell-fix pass skipped ({e})", flush=True)
        return art_data


def sanitize_mongolian_text(text):
    """Auto-correct disallowed words & calques with vowel-harmony inflections."""
    if not isinstance(text, str):
        return text
    replacements = [
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0433\u0434\u0430\u0445\u0442\u0430\u0439\b', 'хэрэглэгдэхтэй'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043b\u0433\u04af\u0439\u0433\u044d\u044d\u0440\b', 'хэрэглэлгүйгээр'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0441\u043d\u0430\u0430\u0440\b', 'хэрэглэснээр'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0433\u0434\u0430\u0436\b', 'хэрэглэгдэж'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0433\u0434\u0430\u0445\b', 'хэрэглэгдэх'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043b\u0442\u0430\u0434\b', 'хэрэглээнд'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043b\u0442\u044b\u0433\b', 'хэрэглээг'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043b\u0442\u044b\u043d\b', 'хэрэглээний'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0445\u0434\u0430\u0430\b', 'хэрэглэхдээ'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0436\u044d\u044d\b', 'хэрэглэжээ'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0434\u0430\u0433\b', 'хэрэглэдэг'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0441\u0430\u043d\b', 'хэрэглэсэн'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0445\u0430\u0430\b', 'хэрэглэхээ'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0445\u0430\u0434\b', 'хэрэглэхэд'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0445\u044b\u0433\b', 'хэрэглэхийг'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0445\u044b\u043d\b', 'хэрэглэхийн'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043b\u0442\b', 'хэрэглээ'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0436\b', 'хэрэглэж'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043d\b', 'хэрэглэн'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u0445\b', 'хэрэглэх'),
        (r'\b\u0430\u0448\u0438\u0433\u043b\u0430\u043d\u0430\b', 'хэрэглэнэ'),
        (r'\bхиймэл оюун ухааныг\b', 'хиймэл оюуныг'),
        (r'\bхиймэл оюун ухааны\b', 'хиймэл оюуны'),
        (r'\bхиймэл оюун ухаанд\b', 'хиймэл оюунд'),
        (r'\bхиймэл оюун ухаанаар\b', 'хиймэл оюунаар'),
        (r'\bхиймэл оюун ухаантай\b', 'хиймэл оюунтай'),
        (r'\bхиймэл оюун ухаан\b', 'хиймэл оюун'),
        (r'\bорон нутгийн загвар', 'төхөөрөмж дээрх загвар'),
        (r'\bорон нутгийн хиймэл оюун', 'төхөөрөмж дээрх хиймэл оюун'),
        (r'\bорон нутгийн LLM\b', 'төхөөрөмж дээрх LLM'),
        (r'\bвэб\b', 'веб'),
        (r'\bгариг\b', 'гараг'),
        (r'\bбүрт\b', 'бүрд'),
        (r'\bтаслаж\b', 'тасалж'),
    ]
    for pattern, rep in replacements:
        def _keep_case(m, r=rep):
            w = m.group(0)
            return r[0].upper() + r[1:] if w and w[0].isupper() else r
        text = re.sub(pattern, _keep_case, text, flags=re.IGNORECASE)
    return text


def resize_and_optimize_image(in_path, out_path):
    """Resize image to 1200x675 and compress to JPEG < 140KB."""
    try:
        from PIL import Image
        with Image.open(in_path) as im:
            im = im.convert("RGB")
            target_w, target_h = 1200, 675
            src_w, src_h = im.size
            src_aspect = src_w / src_h
            target_aspect = target_w / target_h

            if src_aspect > target_aspect:
                new_w = int(src_h * target_aspect)
                left = (src_w - new_w) // 2
                im = im.crop((left, 0, left + new_w, src_h))
            else:
                new_h = int(src_w / target_aspect)
                top = (src_h - new_h) // 2
                im = im.crop((0, top, src_w, top + new_h))

            im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
            for q in [82, 78, 73, 68, 63]:
                im.save(out_path, "JPEG", quality=q, optimize=True, progressive=True)
                if os.path.getsize(out_path) <= 95000:
                    break
        return True
    except ImportError:
        pass

    if shutil.which("ffmpeg"):
        try:
            subprocess.run([
                "ffmpeg", "-y", "-i", in_path,
                "-vf", "scale=1200:675:force_original_aspect_ratio=increase,crop=1200:675",
                "-q:v", "5", out_path
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return True
        except Exception:
            pass

    shutil.copy(in_path, out_path)
    return True


def generate_bfl_flux_photo(bfl_key, prompt, abs_target_path):
    """Generate authentic 16:9 editorial documentary photo via BFL FLUX."""
    if not bfl_key:
        return False

    req_body = {
        "prompt": prompt,
        "aspect_ratio": "16:9"
    }
    req = urllib.request.Request(
        "https://api.bfl.ai/v1/flux-pro-1.1",
        data=json.dumps(req_body).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-key": bfl_key}
    )

    try:
        resp = urllib.request.urlopen(req, timeout=15)
        data = json.loads(resp.read().decode("utf-8"))
        poll_url = data.get("polling_url")
        if not poll_url:
            return False

        for _ in range(25):
            time.sleep(3)
            p_req = urllib.request.Request(poll_url, headers={"x-key": bfl_key})
            p_res = json.loads(urllib.request.urlopen(p_req, timeout=10).read().decode("utf-8"))
            status = p_res.get("status")
            if status == "Ready":
                img_url = p_res["result"]["sample"]
                raw_tmp = abs_target_path + ".tmp.jpg"
                urllib.request.urlretrieve(img_url, raw_tmp)
                resize_and_optimize_image(raw_tmp, abs_target_path)
                if os.path.exists(raw_tmp):
                    os.remove(raw_tmp)
                return True
            elif status in ["Failed", "Error"]:
                print(f"BFL generation failed: {p_res}", flush=True)
                return False
    except Exception as e:
        print(f"Error calling BFL FLUX: {e}", flush=True)
        return False

    return False


def is_clean_editorial_photo(img_path, max_white_border=0.45):
    """Reject white-background product cutouts, flat logos, tiny or portrait images."""
    if not os.path.exists(img_path) or os.path.getsize(img_path) <= 15000:
        return False, "file missing or <15KB"
    raw = None
    try:
        from PIL import Image
        with Image.open(img_path) as im:
            w, h = im.size
            if w < 600 or h > w:
                return False, f"invalid dimensions {w}x{h}"
            sm = im.convert("RGB").resize((32, 18), Image.Resampling.BILINEAR)
            raw = sm.tobytes()
    except ImportError:
        if shutil.which("ffprobe") and shutil.which("ffmpeg"):
            p = subprocess.run(
                ["ffprobe", "-v", "error", "-select_streams", "v:0",
                 "-show_entries", "stream=width,height", "-of", "csv=p=0", img_path],
                capture_output=True, text=True
            )
            wh = p.stdout.strip()
            if wh and "," in wh:
                w, h = map(int, wh.split(",")[:2])
                if w < 600 or h > w:
                    return False, f"invalid dimensions {w}x{h}"
            r = subprocess.run(
                ["ffmpeg", "-v", "error", "-i", img_path, "-vf", "scale=32:18",
                 "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
                capture_output=True
            )
            if len(r.stdout) == 32 * 18 * 3:
                raw = r.stdout
    except Exception as e:
        return False, f"unreadable image: {e}"

    if raw and len(raw) == 32 * 18 * 3:
        border_pts = [
            (x, y) for y in range(18) for x in range(32)
            if y in (0, 1, 16, 17) or x in (0, 1, 30, 31)
        ]
        white_cnt = 0
        for x, y in border_pts:
            idx = (y * 32 + x) * 3
            if raw[idx] > 235 and raw[idx + 1] > 235 and raw[idx + 2] > 235:
                white_cnt += 1
        ratio = white_cnt / len(border_pts)
        if ratio > max_white_border:
            return False, f"white-background border ratio={ratio:.0%} > {max_white_border:.0%}"
    return True, "ok"


def ensure_editorial_photo(bfl_key, art_id, image_prompt, source_url):
    """Create or retrieve a genuine, non-white-background documentary photo."""
    os.makedirs(IMAGES_DIR, exist_ok=True)
    rel_path = f"/images/articles/{art_id}.jpg"
    abs_path = os.path.join(IMAGES_DIR, f"{art_id}.jpg")

    if os.path.exists(abs_path):
        ok, _ = is_clean_editorial_photo(abs_path)
        if ok:
            return rel_path
        os.remove(abs_path)

    if bfl_key and image_prompt:
        print(f"Generating BFL FLUX editorial photo for {art_id}...", flush=True)
        for attempt in range(2):
            prompt = image_prompt if attempt == 0 else (
                f"{image_prompt}, dark moody cinematic studio lighting, full-bleed realistic background, no white background"
            )
            ok = generate_bfl_flux_photo(bfl_key, prompt, abs_path)
            clean, reason = is_clean_editorial_photo(abs_path) if ok else (False, "bfl failed")
            if clean:
                return rel_path
            print(f"Rejected BFL photo attempt {attempt + 1} for {art_id}: {reason}", flush=True)
            if os.path.exists(abs_path):
                os.remove(abs_path)

    if source_url and source_url.startswith("http") and "news.google.com" not in source_url:
        try:
            req = urllib.request.Request(source_url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=8) as resp:
                html = resp.read(250000).decode("utf-8", errors="ignore")
            m = re.search(
                r"<meta[^>]+(?:property|name)=[\x27\"](?:og:image|twitter:image)[\x27\"][^>]+content=[\x27\"](https?://[^\x27\"]+)[\x27\"]",
                html,
                re.I
            )
            if m:
                img_url = m.group(1)
                if "unsplash.com" not in img_url:
                    raw_tmp = abs_path + ".tmp.jpg"
                    urllib.request.urlretrieve(img_url, raw_tmp)
                    resize_and_optimize_image(raw_tmp, abs_path)
                    if os.path.exists(raw_tmp):
                        os.remove(raw_tmp)
                    clean, reason = is_clean_editorial_photo(abs_path)
                    if clean:
                        return rel_path
                    print(f"Rejected source og:image for {art_id}: {reason}", flush=True)
                    if os.path.exists(abs_path):
                        os.remove(abs_path)
        except Exception:
            pass

    return None


def ensure_primary_inline_link(content, primary_url, source_name):
    """Guarantee at least one clean inline <a href> to primary_url if Gemini omitted it."""
    if not content or not primary_url:
        return content
    if '<a ' in content and 'href=' in content:
        return content
    # Inject primary link onto the source name or at the end of the lead paragraph
    safe_link = f'<a href="{primary_url}" target="_blank" rel="noopener noreferrer">{source_name}</a>'
    if source_name in content:
        return content.replace(source_name, safe_link, 1)
    return re.sub(
        r'(</p>)',
        f' ({safe_link}-ийн мэдээллээр).\\1',
        content,
        count=1
    )


def run_pipeline():
    print("=== STARTING AUTONOMOUS AI NEWS PIPELINE (2-PASS EDITORIAL) ===", flush=True)

    keys = load_api_keys()
    gemini_key = keys['GEMINI_API_KEY']
    bfl_key = keys['BFL_API_KEY']
    mn_spell_key = keys['MN_SPELL_KEY']

    if not gemini_key:
        print("ERROR: GEMINI_API_KEY is not configured! Cannot synthesize articles.", flush=True)
        sys.exit(1)

    termbase_block = load_termbase_prompt_block()

    if os.path.exists(ARTICLES_FILE):
        with open(ARTICLES_FILE, 'r', encoding='utf-8') as f:
            articles = json.load(f)
    else:
        articles = []

    print(f"Loaded {len(articles)} existing articles.", flush=True)
    existing_ids = {a.get('id', '') for a in articles if a.get('id')}
    existing_slugs = {a.get('slug', '') for a in articles if a.get('slug')}
    existing_urls = {a.get('primarySourceUrl', '').strip() for a in articles if a.get('primarySourceUrl')}
    existing_titles = {a.get('title', '').strip().lower() for a in articles if a.get('title')}

    feed_data = fetch_feed_items()

    selected_candidates = []
    seen_candidate_slugs = set()
    for feed in FEEDS:
        feed_name = feed['name']
        items = feed_data.get(feed_name, [])
        added_for_feed = 0
        for it in items:
            slug = create_slug(it['clean_title'])
            link = it.get('link', '').strip()
            if slug in existing_slugs or slug in seen_candidate_slugs or link in existing_urls:
                continue
            skip, reason = is_candidate_pre_filtered(it)
            if skip:
                continue
            seen_candidate_slugs.add(slug)
            selected_candidates.append(it)
            added_for_feed += 1
            if added_for_feed >= 2:
                break

    print(f"Selected {len(selected_candidates)} pre-filtered candidates for full-body verification.", flush=True)

    new_articles = []
    mongolia_added = 0

    for item in selected_candidates:
        if len(new_articles) >= 4:
            break
        if item.get('default_category') == 'mongolia' and mongolia_added >= 1:
            continue

        en_title = item['clean_title']
        slug = create_slug(en_title)
        if slug in existing_slugs:
            continue

        print(f"\nFetching primary source: [{item['source']}] {en_title}...", flush=True)
        primary_url, body_text, inline_links = fetch_full_article_body(item['link'], min_chars=600)
        if not primary_url or not body_text:
            print(f"  Skipping: primary article body < 600 chars (refusing to invent facts).", flush=True)
            continue
        if primary_url in existing_urls:
            continue
        print(f"  Extracted {len(body_text)} chars & {len(inline_links)} inline links from {primary_url}", flush=True)

        cat_hint = item.get('default_category', 'tech')
        cat_termbase_block = load_termbase_prompt_block(cat_hint)
        try:
            art_data = generate_article_with_gemini(
                gemini_key, item, primary_url, body_text, inline_links, cat_termbase_block
            )
        except Exception as e:
            print(f"  Failed Gemini 2-pass generation: {e}", flush=True)
            continue

        if not art_data.get('is_relevant', True):
            print(f"  Rejected off-topic story: {en_title} | reason={art_data.get('reject_reason', '')}", flush=True)
            continue

        # Full-article mn-spell check + targeted Gemini correction pass
        if mn_spell_key:
            combined_text = " ".join([
                str(art_data.get('title', '')),
                str(art_data.get('subtitle', '')),
                str(art_data.get('summary', '')),
                str(art_data.get('image_caption', '')),
                str(art_data.get('content', '')),
            ])
            _, flagged = check_spelling_remote(mn_spell_key, combined_text)
            if flagged:
                print(f"  mn-spell flagged {len(flagged)} words {[x['word'] for x in flagged[:8]]} -> running fix pass...", flush=True)
                art_data = fix_flagged_spelling_with_gemini(gemini_key, art_data, flagged)

        mn_title = sanitize_mongolian_text(art_data.get('title', '').strip())
        mn_subtitle = sanitize_mongolian_text(art_data.get('subtitle', '').strip())
        summary = sanitize_mongolian_text(art_data.get('summary', '').strip())
        content = sanitize_mongolian_text(art_data.get('content', '').strip())
        if not mn_title or not summary or not content:
            continue

        # Strip any accidental YouTube or Google News redirect links from content
        content = re.sub(
            r'<a[^>]+href=[\'"]https?://(?:www\.)?(?:youtube\.com|youtu\.be|news\.google\.com)[^\'"]*[\'"][^>]*>(.*?)</a>',
            r'\1',
            content,
            flags=re.S | re.I
        )
        content = ensure_primary_inline_link(content, primary_url, item['source'])

        title_words = len(mn_title.split())
        title_chars = len(mn_title)
        if title_words > 10 or title_chars > 75:
            print(f"  Skipping story with overlong headline ({title_words}w/{title_chars}c): {mn_title}", flush=True)
            continue

        if len(mn_subtitle) > 140:
            sentences = [s.strip() for s in re.split(r'[.!?]', mn_subtitle) if s.strip()]
            mn_subtitle = (sentences[0] + '.') if sentences else mn_subtitle[:136].rsplit(' ', 1)[0] + '.'

        if mn_title.lower() in existing_titles:
            continue

        now_ub = datetime.now(timezone(timedelta(hours=8)))
        date_str = now_ub.strftime('%Y-%m-%d')
        time_str = now_ub.strftime('%H:%M')

        seq = len(new_articles) + 1
        art_id = f"art-{now_ub.strftime('%Y%m%d')}-{int(time.time()) % 10000:04d}"
        while art_id in existing_ids:
            seq += 1
            art_id = f"art-{now_ub.strftime('%Y%m%d')}-{(int(time.time()) + seq) % 10000:04d}"

        cat_id = art_data.get('category') or item.get('default_category', 'tech')
        if item.get('default_category') == 'mongolia':
            cat_id = 'mongolia'
        if cat_id not in ['mongolia', 'tech', 'robotics', 'law', 'industry', 'interview', 'opinion']:
            cat_id = 'tech'

        cat_names = {
            'mongolia': 'МОНГОЛД',
            'tech': 'AI ТЕХНОЛОГИ',
            'robotics': 'РОБОТ',
            'law': 'ХУУЛЬ & БОДЛОГО',
            'industry': 'САЛБАР & БИЗНЕС',
            'interview': 'ЯРИЛЦЛАГА',
            'opinion': 'СУРВАЛЖЛАГА'
        }
        cat_name = cat_names.get(cat_id, 'AI ТЕХНОЛОГИ')

        if cat_id == 'mongolia':
            check_mn = f"{mn_title} {mn_subtitle}".lower()
            if any(k in check_mn for k in ('шатахуун', 'түлш', 'бензин', 'дизель', 'аи-92', 'аи-95')):
                continue
            if not any(k in check_mn for k in ('монгол', 'улаанбаатар', 'цхххя', 'чимэгэ', 'эгүнэ', 'болорсофт')):
                continue

        image_prompt = art_data.get('image_prompt', '')
        cover_img = ensure_editorial_photo(bfl_key, art_id, image_prompt, primary_url)
        if not cover_img:
            print(f"  Skipping [{item['source']}] {mn_title}: no clean unique editorial photo available", flush=True)
            continue

        if cat_id == 'mongolia':
            mongolia_added += 1

        mn_caption = sanitize_mongolian_text(art_data.get('image_caption', f"{item['source']} — {mn_title}").strip())
        plain_words = len(clean_html(content).split())
        est_min = max(3, min(12, round(plain_words / 160)))

        art_obj = {
            'id': art_id,
            'slug': slug,
            'title': mn_title,
            'subtitle': mn_subtitle,
            'category': cat_id,
            'categoryName': cat_name,
            'primarySource': item['source'],
            'primarySourceUrl': primary_url,
            'publishedAt': date_str,
            'publishedTime': time_str,
            'readTime': f'{est_min} мин',
            'tags': art_data.get('tags', [item['source'], cat_name, 'AI 2026']),
            'rank': len(new_articles) + 1,
            'coverImage': cover_img,
            'imageUrl': cover_img,
            'imageCaption': mn_caption,
            'isMainLead': False,
            'isFeatured': False,
            'isHot': (len(new_articles) == 0),
            'summary': summary,
            'content': content,
            'sources': [
                {'name': item['source'], 'url': primary_url}
            ]
        }

        new_articles.append(art_obj)
        existing_ids.add(art_id)
        existing_slugs.add(slug)
        existing_urls.add(primary_url)
        existing_titles.add(mn_title.lower())
        print(f" -> Successfully ingested: [{item['source']}] {mn_title}", flush=True)

    if new_articles:
        print(f"\nAdding {len(new_articles)} new articles to articles.json...", flush=True)
        insert_idx = 1 if len(articles) > 0 and (articles[0].get('category') == 'review' or articles[0].get('isMainLead')) else 0
        updated_articles = articles[:insert_idx] + new_articles + articles[insert_idx:]

        for idx, a in enumerate(updated_articles):
            a['rank'] = idx + 1

        with open(ARTICLES_FILE, 'w', encoding='utf-8') as f:
            json.dump(updated_articles, f, ensure_ascii=False, indent=2)
        print(f"Saved {len(updated_articles)} articles to {ARTICLES_FILE}.", flush=True)
    else:
        print("All priority stories are up to date.", flush=True)

    print("\nRunning scripts/guard.mjs validation...", flush=True)
    res = subprocess.run(['node', 'scripts/guard.mjs'], cwd=PROJECT_DIR)
    if res.returncode != 0:
        sys.exit(res.returncode)

    print("=== AUTONOMOUS NEWS PIPELINE COMPLETED SUCCESSFULLY ===", flush=True)


if __name__ == '__main__':
    run_pipeline()
