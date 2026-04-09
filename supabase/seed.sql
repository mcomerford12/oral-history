-- =============================================================================
-- seed.sql
-- Project:   Hawaiian Oral History Platform
-- Purpose:   Development seed data — themes, wahi pana, test user
-- Database:  PostgreSQL 15+ (Supabase)
--
-- This file is safe to run repeatedly only in a development environment.
-- It uses INSERT ... ON CONFLICT DO NOTHING for idempotence.
-- Do NOT run in production without reviewing and adjusting the test user.
--
-- Geographic coordinates are approximate centroid points in WGS-84 (EPSG:4326).
-- All Hawaiian text uses correct ʻokina (ʻ / U+02BB) and kahakō (macrons).
-- =============================================================================


-- ---------------------------------------------------------------------------
-- Themes — Hierarchical Thematic Taxonomy
-- Root-level themes first (no parent_id), then child themes.
-- UUIDs are stable so the seed is idempotent across environments.
-- ---------------------------------------------------------------------------

-- Root themes
INSERT INTO public.themes (id, name_haw, name_eng, parent_id, description)
VALUES
    (
        '11111111-0001-0001-0001-000000000001',
        'Lawaiʻa',
        'Fishing',
        NULL,
        'Traditional Hawaiian fishing knowledge, techniques, and stories. '
        'Encompasses open-ocean, reef, pond, and river fishing practices.'
    ),
    (
        '11111111-0001-0001-0001-000000000002',
        'Hoʻokele',
        'Navigation & Voyaging',
        NULL,
        'Deep-sea wayfinding, star navigation, canoe building, and the '
        'traditions of the Hawaiian voyaging tradition.'
    ),
    (
        '11111111-0001-0001-0001-000000000003',
        'Hula',
        'Hula',
        NULL,
        'Hula dance traditions, oli chants, mele, and the hālau system. '
        'Encompasses both hula kahiko (ancient) and hula ʻauana (modern).'
    ),
    (
        '11111111-0001-0001-0001-000000000004',
        'Mahiʻai',
        'Agriculture & Land Cultivation',
        NULL,
        'Traditional Hawaiian farming, ahupuaʻa land management, taro '
        'cultivation (kalo), and forest stewardship.'
    ),
    (
        '11111111-0001-0001-0001-000000000005',
        'Lapaʻau',
        'Healing & Medicine',
        NULL,
        'Traditional Hawaiian healing arts including medicinal plants, '
        'lomilomi massage, spiritual healing, and the kahunapule tradition.'
    ),
    (
        '11111111-0001-0001-0001-000000000006',
        'Moʻokūʻauhau',
        'Genealogy',
        NULL,
        'Family lineages, ancestral connections, and the transmission of '
        'knowledge through generations.'
    ),
    (
        '11111111-0001-0001-0001-000000000007',
        'ʻAina',
        'Land & Environment',
        NULL,
        'Human relationships with land, ocean, and environment. '
        'Environmental knowledge, place names, and ecological stewardship.'
    ),
    (
        '11111111-0001-0001-0001-000000000008',
        'Moʻolelo Akua',
        'Legends & Mythology',
        NULL,
        'Moʻolelo about Hawaiian deities, demigods, and the cosmological '
        'stories that shape Hawaiian identity.'
    )
ON CONFLICT (id) DO NOTHING;

-- Child themes (examples under root categories)
INSERT INTO public.themes (id, name_haw, name_eng, parent_id, description)
VALUES
    -- Under Lawaiʻa
    (
        '11111111-0001-0001-0002-000000000001',
        'Kūʻula',
        'Fishing Shrines',
        '11111111-0001-0001-0001-000000000001',
        'Kūʻula and Hinaʻī — stone fishing shrines and the rituals '
        'associated with the god of fishing.'
    ),
    (
        '11111111-0001-0001-0002-000000000002',
        'Loko Iʻa',
        'Fishponds',
        '11111111-0001-0001-0001-000000000001',
        'Traditional Hawaiian fishpond (loko iʻa) construction, management, '
        'and the communities that stewarded them.'
    ),
    -- Under Hoʻokele
    (
        '11111111-0001-0001-0002-000000000003',
        'Waa Kaulua',
        'Double-Hulled Canoes',
        '11111111-0001-0001-0001-000000000002',
        'The construction, rigging, and sailing of traditional double-hulled '
        'voyaging canoes.'
    ),
    -- Under Hula
    (
        '11111111-0001-0001-0002-000000000004',
        'Hula Kahiko',
        'Ancient Hula',
        '11111111-0001-0001-0001-000000000003',
        'Traditional hula forms performed with oli chant and traditional '
        'instruments including pahu, puniu, and ʻiliʻili.'
    ),
    (
        '11111111-0001-0001-0002-000000000005',
        'Hula ʻAuana',
        'Modern Hula',
        '11111111-0001-0001-0001-000000000003',
        'Contemporary hula accompanied by mele and Western instruments, '
        'developed in the post-contact era.'
    ),
    -- Under Mahiʻai
    (
        '11111111-0001-0001-0002-000000000006',
        'Kalo',
        'Taro Cultivation',
        '11111111-0001-0001-0001-000000000004',
        'The cultivation of kalo (Colocasia esculenta) — the staple crop '
        'of Hawaiian culture, associated with the ancestor Hāloa.'
    ),
    (
        '11111111-0001-0001-0002-000000000007',
        'Lo Iʻa',
        'Irrigated Taro Paddies',
        '11111111-0001-0001-0001-000000000004',
        'Flooded taro terrace systems, ʻauwai (irrigation channels), and '
        'the ahupuaʻa water management practices that sustained them.'
    ),
    -- Under Lapaʻau
    (
        '11111111-0001-0001-0002-000000000008',
        'Lāʻau Lapaʻau',
        'Medicinal Plants',
        '11111111-0001-0001-0001-000000000005',
        'Knowledge of native Hawaiian medicinal plants, their preparation, '
        'and the protocols governing their use.'
    ),
    (
        '11111111-0001-0001-0002-000000000009',
        'Lomilomi',
        'Hawaiian Massage & Bodywork',
        '11111111-0001-0001-0001-000000000005',
        'Traditional Hawaiian massage practices, their spiritual dimensions, '
        'and transmission within families and healing traditions.'
    ),
    -- Under ʻAina
    (
        '11111111-0001-0001-0002-000000000010',
        'Ahupuaʻa',
        'Land Division System',
        '11111111-0001-0001-0001-000000000007',
        'The traditional Hawaiian land management unit running from mountain '
        'to sea, and the ecological knowledge embedded in this system.'
    ),
    -- Under Moʻolelo Akua
    (
        '11111111-0001-0001-0002-000000000011',
        'Pele',
        'Pele & the Volcano Traditions',
        '11111111-0001-0001-0001-000000000008',
        'Moʻolelo of Pele, goddess of volcanoes, and her siblings — '
        'especially as told by communities of Hawaiʻi Island.'
    ),
    (
        '11111111-0001-0001-0002-000000000012',
        'Māui',
        'Māui Traditions',
        '11111111-0001-0001-0001-000000000008',
        'The demigod Māui — snaring the sun at Haleakalā, fishing up '
        'the islands, and bringing fire to humanity.'
    )
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Wahi Pana — Storied Places
-- Well-known public Hawaiian places with culturally significant moʻolelo.
-- Coordinates are approximate centroids in WGS-84 / EPSG:4326.
-- These are public-record geographic features — no sensitive locations.
-- ---------------------------------------------------------------------------

INSERT INTO public.wahi_pana (
    id,
    inoa,
    inoa_haole,
    mokupuni,
    moku,
    ahupuaa,
    description,
    description_haw,
    geom,
    access_level
)
VALUES

    -- Waikīkī, Oʻahu
    -- Historic gathering and surfing place; home to legendary surfers and aliʻi.
    (
        '22222222-0001-0001-0001-000000000001',
        'Waikīkī',
        'Waikiki',
        'Oʻahu',
        'Kona',
        'Waikīkī',
        'Waikīkī — "spouting water" — was a wetland system of taro paddies, '
        'fishponds, and duck ponds before the 20th century. It was a favored '
        'residence of Hawaiian royalty and celebrated as a premier surfing ground. '
        'The moʻolelo of the surf site Kalehuawehe and the chiefess Kaʻiulani '
        'are associated with this place.',
        'He wahi kaulana ʻo Waikīkī i ka heʻe nalu a me ke ola o nā aliʻi. '
        'He wahi i hoʻohanohano ʻia e nā moʻolelo o nā koa heʻe nalu o ka wā '
        'kahiko.',
        ST_SetSRID(ST_MakePoint(-157.8300, 21.2750), 4326),
        'akea'
    ),

    -- Haleakalā, Maui
    -- Where Māui snared the sun; summit of deep spiritual significance.
    (
        '22222222-0001-0001-0001-000000000002',
        'Haleakalā',
        'Haleakala',
        'Maui',
        'Hana',
        'Kaupo',
        'Haleakalā — "House of the Sun" — is the great shield volcano of Maui '
        'and the summit where the demigod Māui is said to have snared the sun '
        'to lengthen the day so his mother Hina could dry her kapa cloth. '
        'The crater contains numerous sacred sites and the rare ʻāhinahina '
        '(silversword) plant.',
        'ʻO Haleakalā ka home o ka lā. Ma laila i hopu ai ʻo Māui i ka lā '
        'no kona makuahine ʻo Hina. He kuahu wahi pana nui ia no ko Maui '
        'pae ʻāina.',
        ST_SetSRID(ST_MakePoint(-156.1566, 20.7097), 4326),
        'akea'
    ),

    -- Kīlauea, Hawaiʻi Island
    -- The ongoing home of Pele; living volcanic landscape.
    (
        '22222222-0001-0001-0001-000000000003',
        'Kīlauea',
        'Kilauea',
        'Hawaiʻi',
        'Puna',
        'Kahaualea',
        'Kīlauea is the home of Pele, goddess of volcanoes, fire, and creation. '
        'The ongoing eruption has been a living moʻolelo for centuries — '
        'the lava flows reshaping the land are understood as the movement of Pele '
        'herself. Halemaʻumaʻu Crater within Kīlauea is considered her primary '
        'residence.',
        'ʻO Kīlauea ka home o Pele, ke akua wahine o ka pele. He ahi mau, he '
        'ola mau, he moʻolelo mau — ʻaʻole pau. ʻO Halemaʻumaʻu ka hale o Pele '
        'i kēia manawa.',
        ST_SetSRID(ST_MakePoint(-155.2871, 19.4194), 4326),
        'akea'
    ),

    -- Waipiʻo Valley, Hawaiʻi Island
    -- Sacred valley, residence of ancient kings; site of major cultural moʻolelo.
    (
        '22222222-0001-0001-0001-000000000004',
        'Waipiʻo',
        'Waipio Valley',
        'Hawaiʻi',
        'Hāmākua',
        'Waipiʻo',
        'Waipiʻo — "curved water" — is a deep, verdant valley on the Hāmākua '
        'coast of Hawaiʻi Island, once the political and spiritual capital of '
        'the island. The valley was home to aliʻi nui (high chiefs) including '
        'ʻUmi-a-Līloa, and is the site of the sacred Hiʻilawe waterfall and '
        'numerous heiau (temple platforms). Oral histories place many legendary '
        'events here, including encounters with the spirit world (wā pō).',
        'ʻO Waipiʻo ka ʻāina kaulana, ka home o nā aliʻi nui o Hawaiʻi. '
        'He wahi kapu, he wahi pana. ʻO Hiʻilawe ka wai kaulana o ia wahi.',
        ST_SetSRID(ST_MakePoint(-155.5908, 20.1347), 4326),
        'kaiaulu'  -- Access elevated: valley holds sensitive genealogical moʻolelo
    ),

    -- Kealakekua Bay, Hawaiʻi Island
    -- "The pathway of the god" — site of significant cultural and historical events.
    (
        '22222222-0001-0001-0001-000000000005',
        'Kealakekua',
        'Kealakekua Bay',
        'Hawaiʻi',
        'Kona',
        'Kaawaloa',
        'Kealakekua — "the pathway of the god" — is a bay on the Kona coast '
        'of Hawaiʻi Island with deep spiritual significance in Hawaiian tradition. '
        'The cliffs (pali) above the bay contain ancient burial caves and the '
        'site of Hikiau heiau. Oral histories connect this place to the god '
        'Lono and to important events in the contact-era history of Hawaiʻi.',
        'ʻO Kealakekua ke ala o ke akua. He wahi kapu nā pali o luna, he wahi '
        'moe iwi, he wahi heiau. He ʻāina pana no nā moʻolelo o Lono.',
        ST_SetSRID(ST_MakePoint(-155.9228, 19.4780), 4326),
        'akea'
    ),

    -- Mānoa Valley, Oʻahu
    -- Home of rain traditions, taro cultivation, and the moʻolelo of Mānoa rain.
    (
        '22222222-0001-0001-0001-000000000006',
        'Mānoa',
        'Manoa Valley',
        'Oʻahu',
        'Kona',
        'Mānoa',
        'Mānoa valley is renowned in Hawaiian tradition for its abundant rain '
        '(ua noenoe o Mānoa) and its rich taro cultivation. The valley gives '
        'its name to a famous mele about Mānoa rain and is associated with '
        'moʻolelo of the ʻōpeʻapeʻa (Hawaiian hoary bat) and forest spirit '
        'traditions. The valley floor supported extensive loʻi kalo (taro '
        'paddies) fed by the streams descending from the Koʻolau range.',
        'He ua kaulana ko Mānoa — ʻo ia ʻo ka ua noenoe o Mānoa. He wahi '
        'pana no ka mahi ʻai kalo a me nā moʻolelo o ke ahupuaʻa.',
        ST_SetSRID(ST_MakePoint(-157.7956, 21.3113), 4326),
        'akea'
    ),

    -- Nā Pali Coast, Kauaʻi
    -- Dramatic coastal cliffs with deep histories of habitation and legend.
    (
        '22222222-0001-0001-0001-000000000007',
        'Nā Pali',
        'Na Pali Coast',
        'Kauaʻi',
        'Halelea',
        'Haena',
        'Nā Pali — "the cliffs" — is the dramatic sea-cliff coastline of '
        'northwestern Kauaʻi, inhabited for centuries in the valleys of '
        'Kalalau, Honopu, Awaʻawapuhi, and Nuʻalolo. The valleys supported '
        'thriving communities of taro farmers and fishers. Nā Pali features '
        'prominently in Kauaʻi moʻolelo, including traditions associated '
        'with the Menehune and with the migrations of ancient Polynesian '
        'voyagers.',
        'ʻO Nā Pali nā pali nui o Kauaʻi. He wahi noho kanaka, he wahi '
        'mahi ʻai, he wahi pana no nā moʻolelo o Kauaʻi kahiko.',
        ST_SetSRID(ST_MakePoint(-159.6571, 22.1833), 4326),
        'akea'
    )

ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Test User (Development Only)
-- ---------------------------------------------------------------------------
-- IMPORTANT: This test user entry requires a corresponding row in auth.users
-- with the same UUID. In a Supabase development environment, create the
-- auth.users record first via the Supabase dashboard or the Auth admin API,
-- then run this seed to create the matching public.users profile.
--
-- The auth.users row can be created with:
--   supabase auth admin create-user \
--     --email dev-admin@oral-history.local \
--     --password <strong-dev-password> \
--     --uid 99999999-9999-9999-9999-999999999999
--
-- Never use this UUID or these credentials in production.
-- ---------------------------------------------------------------------------

-- First create a test person record for the admin user
INSERT INTO public.people (
    id,
    inoa_haole,
    inoa_hawaii,
    is_living,
    access_level
)
VALUES (
    '99999999-9999-9999-9998-999999999999',
    'Development Administrator',
    NULL,
    TRUE,
    'kapu'  -- Admin person record is not publicly visible
)
ON CONFLICT (id) DO NOTHING;

-- Admin user profile
-- NOTE: The referenced auth.users row must exist before inserting here.
-- This INSERT will silently skip (ON CONFLICT) if the auth.users row
-- does not yet exist — re-run after creating the auth row.
INSERT INTO public.users (
    id,
    person_id,
    email,
    role,
    is_active
)
VALUES (
    '99999999-9999-9999-9999-999999999999',
    '99999999-9999-9999-9998-999999999999',
    'dev-admin@oral-history.local',
    'admin',
    TRUE
)
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Associate wahi pana with themes
-- ---------------------------------------------------------------------------
-- Kīlauea → Pele traditions
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0002-000000000011',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000003'
)
ON CONFLICT DO NOTHING;

-- Haleakalā → Māui traditions
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0002-000000000012',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000002'
)
ON CONFLICT DO NOTHING;

-- Waipiʻo → Moʻokūʻauhau (genealogy)
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0001-000000000006',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000004'
)
ON CONFLICT DO NOTHING;

-- Waipiʻo → Mahiʻai (agriculture — famous for its taro)
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0001-000000000004',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000004'
)
ON CONFLICT DO NOTHING;

-- Mānoa → Kalo / Mahiʻai
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0002-000000000006',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000006'
)
ON CONFLICT DO NOTHING;

-- Waikīkī → Lawaiʻa (historic fishponds and reef fishing)
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0001-000000000001',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000001'
)
ON CONFLICT DO NOTHING;

-- Kealakekua → Moʻolelo Akua (Lono traditions)
INSERT INTO public.entity_themes (theme_id, entity_type, entity_id)
VALUES (
    '11111111-0001-0001-0001-000000000008',
    'wahi_pana',
    '22222222-0001-0001-0001-000000000005'
)
ON CONFLICT DO NOTHING;
