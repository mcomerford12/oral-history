# Research Findings

## 1. Hawaiian ASR — Current State

**No purpose-built Hawaiian ASR model exists.** This is the most critical finding.

- Zero Whisper fine-tunes for ʻŌlelo Hawaiʻi on Hugging Face
- Zero Hawaiian-language audio datasets publicly available
- Hawaiian is absent from Mozilla Common Voice, OpenSLR, and ELAR
- Base Whisper large-v3 will attempt Hawaiian but output is unreliable — may hallucinate Samoan, Tahitian, or Māori text
- ~2,000-3,000 native speakers, ~20,000+ second-language speakers

**Closest precedent: Te Hiku Media (Māori ASR)**
- Built ~300 hours of Māori speech corpus from radio archives + community recordings
- Achieved ~24% word error rate — usable for assisted transcription with human review
- Explicit data sovereignty: model NOT publicly released, requires community approval
- This is the realistic benchmark for Hawaiian ASR within a few years

**Strategy for this platform:**
1. Use base Whisper large-v3 as draft assist only (even 50% accuracy saves transcriptionist time)
2. Build the corpus as a platform byproduct — every reviewed transcription becomes training data
3. After 50+ hours of reviewed Hawaiian transcriptions, fine-tuning becomes viable
4. Self-host Whisper inference for community/restricted content (never send kapu recordings to OpenAI)
5. Engage Kaipuleohone Archive at UH Mānoa for existing aligned audio+transcript materials

**Potential training data sources (all require negotiation):**

| Source | Format | Scale | Access |
|--------|--------|-------|--------|
| Kaipuleohone Archive (UH Mānoa) | WAV + ELAN transcripts | Tens of hours | By request |
| Ululoa (Bishop Museum) | Analog tape, partially digitized | Hundreds of hours | Institutional |
| Hawaiʻi State Archives | Mixed | Unknown | Physical access |
| ʻŌiwi TV | Video/audio broadcast | Years of content | Not licensed for ML |
| Hoʻolaupahi Hawaiian Newspapers | Text only (not audio) | ~125,000 pages | Online via Ulukau |

## 2. Existing Hawaiian Digital Archives

**Ulukau (Hawaiian Electronic Library)** — ulukau.org
- Operated by Kamehameha Publishing (Kamehameha Schools) + UH Hilo
- Hawaiian-language newspapers (125,000+ pages, 1834-1948), dictionaries, literature
- Primarily text, not audio. No public API. Searchable OCR (imperfect with diacriticals)
- Valuable for NLP training, spell-checking, place name databases

**Bishop Museum** — bishopmuseum.org
- World's largest Polynesian cultural collection
- Significant audio holdings (wax cylinders, reel-to-reel) — partially digitized
- No public API. Requires institutional coordination for archive access

**UH Mānoa Repositories:**
- ScholarSpace (DSpace) — OAI-PMH API, has Hawaiian-medium theses
- Kaipuleohone Language Archive — ELAN-annotated audio, CMDI metadata, Pacific languages
- Hamilton Library Hawaiian Collection — maps, photographs, manuscripts

**Hawaiʻi State Archives** — Kingdom-era documents, land records, vital records. Under-resourced digitization.

**Papakilo Database (Kamehameha Schools)** — papakilo.org — 19th century land records, genealogies. Highly relevant for moʻokūʻauhau.

## 3. Metadata Standards

Recommend adopting alongside Dublin Core:

**Local Contexts TK Labels** — Machine-readable tags for indigenous cultural materials. Maps directly to kapu/kaiāulu/ʻohana/akea access model. Being adopted by Smithsonian, AILLA, and others. Can be stored as metadata fields in PostgreSQL. The Local Contexts Hub provides a registration system.

| Standard | Used By | Relevance |
|----------|---------|-----------|
| Dublin Core | Ulukau, ScholarSpace | Baseline interoperability |
| OAI-PMH | ScholarSpace (DSpace) | Metadata harvesting |
| CMDI/IMDI | Kaipuleohone, ELAR | Language archive standard |
| Local Contexts TK Labels | Emerging adoption | Indigenous access control |

## 4. Legal / Organizational Models

**Recommended: 501(c)(3) nonprofit with data trust agreement**

- Board composition requiring majority Native Hawaiian membership
- Explicit data sovereignty policy (modeled on Te Hiku Media's declaration)
- Separate irrevocable data trust holds the actual data; nonprofit runs operations
- Data governance committee (formalized Kahu role) with authority over research access
- Can receive federal grants (NEH, IMLS, Administration for Native Americans)

**Key institutional relationships:**
- OHA — potential funding partner (but data housed by OHA subject to state public records law)
- Kamehameha Schools — major potential partner/funder (runs Ulukau, Papakilo)
- UH Hilo Ka Haka ʻUla O Keʻelikōlani — Hawaiian language institutional home
- UH Mānoa Linguistics — Kaipuleohone archive, potential ASR research collaboration

**Note:** No federally recognized Hawaiian tribe exists (Akaka Bill never passed). Legal frameworks available to Native American tribes don't apply. Platform must rely on nonprofit/trust structures rather than tribal sovereignty.

## 5. Reference Platforms

**Mukurtu CMS** — Most relevant precedent for cultural protocol access controls
- Drupal-based, open source. Used by 500+ communities
- Cultural Protocols: access controlled by community-defined protocols (similar to kapu model)
- Integrates Local Contexts TK Labels
- Limitations: PHP monolith, no media pipeline, limited mobile/offline, doesn't scale for video

**FirstVoices** — Community-controlled language platform (BC, Canada)
- 70+ First Nations communities. Has REST API and mobile apps
- Good governance model (indigenous board control, community data ownership)
- Optimized for language learning, not oral history archiving

**Te Hiku Media / Papa Reo** — Most important reference for ASR strategy
- Māori-controlled. Built ASR from community's own recordings with community consent
- Data sovereignty: community recordings train community's model

**AILLA (UT Austin)** — Gold standard for "dark archive" pattern
- Separates archiving (preservation) from access (visibility)
- Even closed/restricted materials are preserved safely — just invisible until community opens them
- Model for kapu tier: archived but inaccessible without Kahu approval

**PARADISEC (Australia)** — Standard for Pacific language archival
- Open, lossless formats (WAV, Ogg, FLAC) — aligns with our WAV/MKV choices
- OAIS compliance framework for long-term preservation
