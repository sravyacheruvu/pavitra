import { useRef, useState } from "react";
import {
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { veranda } from "../theme/colors";
import { cardGlow } from "../components/ui";
import { LANGUAGES, UILang, useLang } from "../i18n";
import { toScript } from "../i18n/script";
import { usePanchang } from "../hooks/usePanchang";
import { formatTime } from "../services/panchang";
import {
  nextFestival,
  observedDateFor,
  daysUntil,
  formatFestivalDate,
} from "../data/festivalContent";
import { festivalBanner } from "../data/festivalImage";
import { getDailyShloka, verseInScript } from "../data/gitaShloka";

const APP_ICON = require("../../assets/icon.png");
const SANKRANTI_ART = require("../assets/festivals/lamps.jpg");
const SAFFRON_ART = require("../assets/festivals/saffron.jpg");

type Props = {
  onOpenAuth: (mode: "login" | "signup") => void;
};

const PILLARS = [
  {
    num: "01",
    eyebrow: "DAILY VERANDA",
    title: "Location-accurate Panchangam & personal Sankalpam",
    body: "Sunrise, sunset, tithi, nakshatra, yoga, and karana computed for your exact city — whether you live in Hyderabad, Bengaluru, Seattle, London, or Sydney. Your daily sankalpam weaves your name, gotra, and local panchangam automatically.",
    highlights: [
      "Amanta & Purnimanta traditions supported",
      "Weekday Daily Pooja tailored to your Ishta Devata",
      "Nitya Bhagavad Gita shloka with meaning",
    ],
    icon: "weather-sunset" as const,
  },
  {
    num: "02",
    eyebrow: "MUHURTAM & TIMINGS",
    title: "Auspicious windows at a single calm glance",
    body: "Know when Brahma Muhurtam, Abhijit Muhurtam, and Amrit Kalam begin in your local time zone — and see Rahu Kalam, Yamagandam, Varjyam, and Durmuhurtam clearly marked before you start something important.",
    highlights: [
      "Live active-window indicator throughout the day",
      "Calculated from local solar rise & set, never static tables",
      "Clear Shubha (mango) & Varjyam (terracotta) cues",
    ],
    icon: "clock-outline" as const,
  },
  {
    num: "03",
    eyebrow: "GUIDED FESTIVAL POOJAS",
    title: "Step-by-step vidhi, samagri checklists & 108 namavalis",
    body: "Prepare for 14 major festivals with Sankshipta (25-min) and Sampurna (full) vidhis, Shodashopachara guidance, interactive samagri checklists, Ashtottara 108 namavalis, and traditional prasadam recipes.",
    highlights: [
      "Makara Sankranthi, Ugadi, Diwali, Ganesh Chaturthi & more",
      "Vishnu, Saraswati, Rama & Krishna Ashtottara 108 namavalis",
      "Location-aware observance dates for diaspora families",
    ],
    icon: "lamp" as const,
  },
  {
    num: "04",
    eyebrow: "FAMILY TITHI VAULT",
    title: "Never miss a Janma Tithi birthday or Shraddha",
    body: "Enter a family member's Gregorian birth, anniversary, or remembrance date once. Pavitra derives their traditional lunar Janma Tithi and tracks the exact upcoming Gregorian date every single year.",
    highlights: [
      "Automatic tithi-to-Gregorian yearly conversion",
      "Sorted countdown of upcoming family observances",
      "Private by default — your family details stay yours",
    ],
    icon: "account-group-outline" as const,
  },
];

const STEPS = [
  {
    step: "1",
    title: "Choose your script & city",
    body: "Pick from 10 Indian scripts and set your home city (or use GPS) so sunrise, tithi, and festival dates match where you actually live.",
  },
  {
    step: "2",
    title: "Personalize your veranda",
    body: "Optionally add your name, gotra, tradition (Amanta or Purnimanta), followed deities, and family tithi dates — everything stays editable anytime.",
  },
  {
    step: "3",
    title: "Return each morning",
    body: "Open Pavitra for a quiet 2-minute daily sankalpam, check auspicious timings, or follow a complete guided pooja on festival mornings.",
  },
];

const SURYA_MANTRA_SA = "ॐ सूर्याय नमः";

export default function WebLandingScreen({ onOpenAuth }: Props) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const isMedium = width >= 680;

  const scrollRef = useRef<ScrollView>(null);
  const [sectionY, setSectionY] = useState<Record<string, number>>({});

  const { lang, setLang } = useLang();
  const { panchang: p, timeZone: tz } = usePanchang();

  const festival = nextFestival(p.date, p.location);
  const festivalIso = observedDateFor(festival, p.location);
  const festivalDays = daysUntil(festivalIso, p.date, tz);
  const shloka = getDailyShloka(p.date, tz);

  const term = (roman: string, sa?: string) =>
    lang === "en" || !sa ? roman : toScript(sa, lang);

  const scrollTo = (key: string) => {
    const y = sectionY[key];
    if (typeof y === "number") {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
    }
  };

  const openPath = (path: string) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.open(path, "_blank", "noopener,noreferrer");
    } else {
      Linking.openURL(`https://pavitra.app${path}`).catch(() => {});
    }
  };

  const wrapStyle = {
    width: "100%" as const,
    maxWidth: 1120,
    alignSelf: "center" as const,
    paddingHorizontal: isWide ? 32 : 20,
  };

  const activeLangMeta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const sampleMantra =
    lang === "en" ? "Om Suryaya Namaha" : toScript(SURYA_MANTRA_SA, lang);

  return (
    <View style={{ flex: 1, backgroundColor: veranda.parchment }}>
      {/* ── Top Navigation Bar (Carved Teak) ───────────────────────── */}
      <View
        style={{
          backgroundColor: veranda.teak,
          borderBottomWidth: 1,
          borderBottomColor: `${veranda.brass}40`,
        }}
      >
        <View
          style={{
            ...wrapStyle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingVertical: 14,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
            <Image
              source={APP_ICON}
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: `${veranda.brass}66`,
              }}
            />
            <View>
              <Text
                className="font-display text-xl font-bold"
                style={{ color: veranda.brass, letterSpacing: 0.3 }}
              >
                Pavitra
              </Text>
              {isMedium ? (
                <Text
                  style={{
                    color: `${veranda.parchment}AA`,
                    fontSize: 11,
                    letterSpacing: 1.1,
                    textTransform: "uppercase",
                  }}
                >
                  The Digital Veranda
                </Text>
              ) : null}
            </View>
          </View>

          {isWide ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 26 }}>
              <Pressable onPress={() => scrollTo("features")}>
                <Text style={{ color: `${veranda.parchment}D9`, fontSize: 14, fontWeight: "500" }}>
                  Features
                </Text>
              </Pressable>
              <Pressable onPress={() => scrollTo("scripts")}>
                <Text style={{ color: `${veranda.parchment}D9`, fontSize: 14, fontWeight: "500" }}>
                  10 Scripts
                </Text>
              </Pressable>
              <Pressable onPress={() => scrollTo("sankranthi")}>
                <Text style={{ color: `${veranda.parchment}D9`, fontSize: 14, fontWeight: "500" }}>
                  Sankranthi
                </Text>
              </Pressable>
              <Pressable onPress={() => scrollTo("how")}>
                <Text style={{ color: `${veranda.parchment}D9`, fontSize: 14, fontWeight: "500" }}>
                  How it works
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Pressable
              onPress={() => onOpenAuth("login")}
              style={{
                borderWidth: 1,
                borderColor: `${veranda.brass}70`,
                borderRadius: 999,
                paddingHorizontal: 16,
                paddingVertical: 8,
              }}
            >
              <Text style={{ color: veranda.parchment, fontSize: 13, fontWeight: "600" }}>
                Sign in
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onOpenAuth("signup")}
              style={{
                backgroundColor: veranda.marigold,
                borderRadius: 999,
                paddingHorizontal: 18,
                paddingVertical: 9,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>
                Get started
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1 }}>
        {/* ── Hero Section ──────────────────────────────────────────── */}
        <View
          style={{
            backgroundColor: veranda.teak,
            borderBottomWidth: 1,
            borderBottomColor: `${veranda.brass}44`,
            paddingTop: isWide ? 64 : 40,
            paddingBottom: isWide ? 76 : 48,
          }}
        >
          <View
            style={{
              ...wrapStyle,
              flexDirection: isWide ? "row" : "column",
              alignItems: isWide ? "center" : "stretch",
              gap: isWide ? 48 : 34,
            }}
          >
            {/* Hero Left Copy */}
            <View style={{ flex: 1.1 }}>
              <Text
                style={{
                  color: veranda.brass,
                  fontSize: 12,
                  fontWeight: "700",
                  letterSpacing: 2.2,
                  textTransform: "uppercase",
                }}
              >
                MAKARA SANKRANTHI RELEASE · JANUARY 14, 2027
              </Text>

              <Text
                className="font-display font-bold"
                style={{
                  color: veranda.parchment,
                  fontSize: isWide ? 48 : 34,
                  lineHeight: isWide ? 56 : 42,
                  letterSpacing: -0.6,
                  marginTop: 14,
                }}
              >
                A calm digital veranda for daily panchangam, sankalpam, and guided poojas.
              </Text>

              <Text
                style={{
                  color: `${veranda.parchment}CC`,
                  fontSize: isWide ? 17 : 15,
                  lineHeight: isWide ? 28 : 24,
                  marginTop: 18,
                  maxWidth: 560,
                }}
              >
                Pavitra brings location-accurate Hindu calendar timings, personalized daily
                sankalpam, step-by-step festival rituals, and family Janma Tithi tracking into one
                uncluttered space — readable across 10 Indian scripts.
              </Text>

              {/* Hero CTAs */}
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 12,
                  marginTop: 28,
                }}
              >
                <Pressable
                  onPress={() => onOpenAuth("signup")}
                  style={{
                    backgroundColor: veranda.marigold,
                    borderRadius: 999,
                    paddingHorizontal: 26,
                    paddingVertical: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
                    Create free account
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                </Pressable>

                <Pressable
                  onPress={() => onOpenAuth("login")}
                  style={{
                    borderWidth: 1,
                    borderColor: `${veranda.brass}80`,
                    borderRadius: 999,
                    paddingHorizontal: 24,
                    paddingVertical: 14,
                  }}
                >
                  <Text style={{ color: veranda.parchment, fontSize: 15, fontWeight: "600" }}>
                    Sign in to web app
                  </Text>
                </Pressable>
              </View>

              {/* Quiet trust / platform strip */}
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 20,
                  marginTop: 28,
                  paddingTop: 22,
                  borderTopWidth: 1,
                  borderTopColor: `${veranda.brass}28`,
                }}
              >
                {[
                  { icon: "globe-outline" as const, label: "Web & PWA live today" },
                  { icon: "phone-portrait-outline" as const, label: "iOS & Android for Sankranthi" },
                  { icon: "shield-checkmark-outline" as const, label: "Zero ads · Private family vault" },
                ].map((item) => (
                  <View key={item.label} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Ionicons name={item.icon} size={15} color={veranda.brass} />
                    <Text style={{ color: `${veranda.parchment}BA`, fontSize: 13 }}>
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Hero Right: LIVE Veranda Preview Card */}
            <View style={{ flex: 0.9 }}>
              <View
                style={{
                  backgroundColor: veranda.parchment,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: `${veranda.brass}66`,
                  overflow: "hidden",
                  ...cardGlow,
                }}
              >
                {/* Live card header */}
                <View
                  style={{
                    backgroundColor: veranda.parchmentMuted,
                    borderBottomWidth: 1,
                    borderBottomColor: `${veranda.brass}38`,
                    paddingHorizontal: 20,
                    paddingVertical: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <View>
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "700",
                        letterSpacing: 1.5,
                        color: veranda.goldDark,
                        textTransform: "uppercase",
                      }}
                    >
                      LIVE TODAY · {p.location?.name ?? "YOUR LOCATION"}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: veranda.teakSubtle,
                        marginTop: 2,
                      }}
                    >
                      Sunrise {formatTime(p.sun.sunrise, tz)} · Sunset {formatTime(p.sun.sunset, tz)}
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: `${veranda.brass}24`,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: veranda.teak }}>
                      {activeLangMeta.native}
                    </Text>
                  </View>
                </View>

                {/* Live Tithi + Timings */}
                <View style={{ padding: 20 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      letterSpacing: 1.2,
                      color: veranda.teakSubtle,
                      textTransform: "uppercase",
                    }}
                  >
                    {term(p.masa, p.masaSa)} Māsa · {term(p.samvatsara, p.samvatsaraSa)}
                  </Text>
                  <Text
                    className="font-display font-bold"
                    style={{
                      fontSize: 28,
                      lineHeight: 34,
                      color: veranda.teak,
                      marginTop: 4,
                    }}
                  >
                    {term(p.tithi.paksha, p.tithi.pakshaSa)} {term(p.tithi.name, p.tithi.sa)}
                  </Text>
                  <Text style={{ fontSize: 13, color: veranda.teakSubtle, marginTop: 4 }}>
                    Nakshatra: <Text style={{ fontWeight: "600", color: veranda.teak }}>{term(p.nakshatra.name, p.nakshatra.sa)}</Text>
                    {" · "}Yoga: <Text style={{ fontWeight: "600", color: veranda.teak }}>{term(p.yoga.name, p.yoga.sa)}</Text>
                  </Text>

                  {/* Auspicious / Caution strip */}
                  <View
                    style={{
                      flexDirection: "row",
                      gap: 10,
                      marginTop: 16,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: "#F0FDF4",
                        borderWidth: 1,
                        borderColor: `${veranda.mango}30`,
                        borderRadius: 12,
                        padding: 11,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          letterSpacing: 0.9,
                          color: veranda.mango,
                          textTransform: "uppercase",
                        }}
                      >
                        Abhijit (Shubha)
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: veranda.teak, marginTop: 3 }}>
                        {formatTime(p.windows.abhijit.start, tz)} – {formatTime(p.windows.abhijit.end, tz)}
                      </Text>
                    </View>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: "#FEF2F2",
                        borderWidth: 1,
                        borderColor: `${veranda.terracotta}28`,
                        borderRadius: 12,
                        padding: 11,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          letterSpacing: 0.9,
                          color: veranda.terracotta,
                          textTransform: "uppercase",
                        }}
                      >
                        Rahu Kalam
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: veranda.teak, marginTop: 3 }}>
                        {formatTime(p.windows.rahuKalam.start, tz)} – {formatTime(p.windows.rahuKalam.end, tz)}
                      </Text>
                    </View>
                  </View>

                  {/* Upcoming Festival mini banner */}
                  <View
                    style={{
                      marginTop: 14,
                      borderRadius: 14,
                      overflow: "hidden",
                      borderWidth: 1,
                      borderColor: `${veranda.brass}44`,
                      backgroundColor: veranda.teak,
                    }}
                  >
                    <Image
                      source={festivalBanner(festival.slug)}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        width: "100%",
                        height: "100%",
                        opacity: 0.35,
                      }}
                      resizeMode="cover"
                    />
                    <View
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: "700",
                            letterSpacing: 1.2,
                            color: veranda.brass,
                            textTransform: "uppercase",
                          }}
                        >
                          NEXT FESTIVAL · {festivalDays === 0 ? "TODAY" : `IN ${festivalDays} DAYS`}
                        </Text>
                        <Text
                          className="font-display font-bold"
                          style={{ fontSize: 17, color: veranda.parchment, marginTop: 2 }}
                          numberOfLines={1}
                        >
                          {festival.name.en}
                        </Text>
                        <Text style={{ fontSize: 12, color: `${veranda.parchment}C4`, marginTop: 1 }}>
                          {formatFestivalDate(festivalIso)}
                        </Text>
                      </View>
                      <Ionicons name="sparkles" size={18} color={veranda.brass} />
                    </View>
                  </View>

                  {/* Quick interactive script preview pills */}
                  <View style={{ marginTop: 14 }}>
                    <Text
                      style={{
                        fontSize: 11,
                        color: veranda.teakSubtle,
                        marginBottom: 8,
                      }}
                    >
                      Try switching script live:
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                      {LANGUAGES.slice(0, 6).map((l) => {
                        const active = lang === l.code;
                        return (
                          <Pressable
                            key={l.code}
                            onPress={() => setLang(l.code as UILang)}
                            style={{
                              borderRadius: 999,
                              paddingHorizontal: 11,
                              paddingVertical: 5,
                              borderWidth: 1,
                              borderColor: active ? veranda.marigold : `${veranda.brass}55`,
                              backgroundColor: active ? veranda.marigold : "#FFFFFF",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: "600",
                                color: active ? "#FFFFFF" : veranda.teak,
                              }}
                            >
                              {l.native}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* ── Four Pillars Showcase ─────────────────────────────────── */}
        <View
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setSectionY((prev) => ({ ...prev, features: y }));
          }}
          style={{ paddingVertical: isWide ? 76 : 48 }}
        >
          <View style={wrapStyle}>
            <View style={{ maxWidth: 640 }}>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  letterSpacing: 2,
                  color: veranda.goldDark,
                  textTransform: "uppercase",
                }}
              >
                INSIDE PAVITRA
              </Text>
              <Text
                className="font-display font-bold"
                style={{
                  fontSize: isWide ? 36 : 28,
                  lineHeight: isWide ? 44 : 35,
                  color: veranda.teak,
                  marginTop: 8,
                  letterSpacing: -0.4,
                }}
              >
                Everything your home needs for daily dharma — without clutter or noise.
              </Text>
              <Text
                style={{
                  fontSize: 16,
                  lineHeight: 26,
                  color: veranda.teakSubtle,
                  marginTop: 12,
                }}
              >
                Designed with the quiet rhythm of a morning veranda: reliable astronomical timings,
                clear ritual steps, and a private place for your family's sacred calendar.
              </Text>
            </View>

            <View
              style={{
                flexDirection: isMedium ? "row" : "column",
                flexWrap: "wrap",
                gap: 20,
                marginTop: 36,
              }}
            >
              {PILLARS.map((item) => (
                <View
                  key={item.num}
                  style={{
                    width: isMedium ? "48.5%" : "100%",
                    backgroundColor: "#FFFFFF",
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: `${veranda.brass}48`,
                    padding: 24,
                    ...cardGlow,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        letterSpacing: 1.5,
                        color: veranda.goldDark,
                      }}
                    >
                      {item.num} · {item.eyebrow}
                    </Text>
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        backgroundColor: veranda.turmeric,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <MaterialCommunityIcons name={item.icon} size={19} color={veranda.marigold} />
                    </View>
                  </View>

                  <Text
                    className="font-display font-bold"
                    style={{
                      fontSize: 22,
                      lineHeight: 29,
                      color: veranda.teak,
                      marginTop: 14,
                    }}
                  >
                    {item.title}
                  </Text>

                  <Text
                    style={{
                      fontSize: 14.5,
                      lineHeight: 23,
                      color: veranda.teakSubtle,
                      marginTop: 10,
                    }}
                  >
                    {item.body}
                  </Text>

                  <View
                    style={{
                      marginTop: 16,
                      paddingTop: 14,
                      borderTopWidth: 1,
                      borderTopColor: `${veranda.brass}28`,
                      gap: 7,
                    }}
                  >
                    {item.highlights.map((h) => (
                      <View key={h} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Ionicons name="checkmark-circle" size={15} color={veranda.mango} />
                        <Text style={{ fontSize: 13.5, color: veranda.teak, flex: 1 }}>{h}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── 10 Scripts Interactive Band ───────────────────────────── */}
        <View
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setSectionY((prev) => ({ ...prev, scripts: y }));
          }}
          style={{
            backgroundColor: veranda.parchmentMuted,
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: `${veranda.brass}38`,
            paddingVertical: isWide ? 72 : 48,
          }}
        >
          <View
            style={{
              ...wrapStyle,
              flexDirection: isWide ? "row" : "column",
              alignItems: isWide ? "center" : "stretch",
              gap: isWide ? 48 : 28,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  letterSpacing: 2,
                  color: veranda.goldDark,
                  textTransform: "uppercase",
                }}
              >
                READ IN YOUR MOTHER TONGUE
              </Text>
              <Text
                className="font-display font-bold"
                style={{
                  fontSize: isWide ? 34 : 26,
                  lineHeight: isWide ? 42 : 34,
                  color: veranda.teak,
                  marginTop: 8,
                }}
              >
                One devotion, 10 Indian scripts — transliterated accurately.
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 24,
                  color: veranda.teakSubtle,
                  marginTop: 12,
                }}
              >
                Whether your family reads Telugu, Devanagari, Tamil, Kannada, Malayalam, Gujarati,
                Gurmukhi, Bengali, Marathi, or English transliteration, Pavitra renders every tithi,
                mantra, and Gita shloka in the script you grew up with.
              </Text>

              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 22 }}>
                {LANGUAGES.map((l) => {
                  const active = lang === l.code;
                  return (
                    <Pressable
                      key={l.code}
                      onPress={() => setLang(l.code as UILang)}
                      style={{
                        borderRadius: 999,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderWidth: 1,
                        borderColor: active ? veranda.marigold : `${veranda.brass}60`,
                        backgroundColor: active ? veranda.marigold : "#FFFFFF",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontWeight: "600",
                          color: active ? "#FFFFFF" : veranda.teak,
                        }}
                      >
                        {l.native}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Live Mantra & Gita Shloka Specimen Card */}
            <View
              style={{
                flex: 0.95,
                backgroundColor: "#FFFFFF",
                borderRadius: 20,
                borderWidth: 1,
                borderColor: `${veranda.brass}55`,
                padding: 24,
                ...cardGlow,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  letterSpacing: 1.5,
                  color: veranda.goldDark,
                  textTransform: "uppercase",
                }}
              >
                SURYA MANTRA · {activeLangMeta.label.toUpperCase()}
              </Text>
              <Text
                className="font-display font-bold"
                style={{
                  fontSize: 26,
                  lineHeight: 36,
                  color: veranda.teak,
                  marginTop: 8,
                }}
              >
                {sampleMantra}
              </Text>
              <Text style={{ fontSize: 13.5, color: veranda.teakSubtle, marginTop: 4 }}>
                Salutations to the Sun, giver of light and nourishment.
              </Text>

              <View
                style={{
                  marginTop: 20,
                  paddingTop: 18,
                  borderTopWidth: 1,
                  borderTopColor: `${veranda.brass}30`,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    letterSpacing: 1.5,
                    color: veranda.goldDark,
                    textTransform: "uppercase",
                  }}
                >
                  TODAY'S NITYA SHLOKA · BHAGAVAD GITA {shloka.ref}
                </Text>
                <Text
                  style={{
                    fontSize: 16,
                    lineHeight: 26,
                    fontWeight: "600",
                    color: veranda.teak,
                    marginTop: 8,
                  }}
                >
                  {verseInScript(shloka.iast, lang)}
                </Text>
                <Text
                  style={{
                    fontSize: 13.5,
                    lineHeight: 21,
                    color: veranda.teakSubtle,
                    marginTop: 8,
                  }}
                >
                  {shloka.meaning.en}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Makara Sankranthi Launch Spotlight ────────────────────── */}
        <View
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setSectionY((prev) => ({ ...prev, sankranthi: y }));
          }}
          style={{ paddingVertical: isWide ? 76 : 48 }}
        >
          <View style={wrapStyle}>
            <View
              style={{
                borderRadius: 24,
                overflow: "hidden",
                backgroundColor: veranda.teak,
                borderWidth: 1,
                borderColor: `${veranda.brass}55`,
                ...cardGlow,
              }}
            >
              <Image
                source={SANKRANTI_ART}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: "100%",
                  height: "100%",
                  opacity: 0.24,
                }}
                resizeMode="cover"
              />
              <View
                style={{
                  padding: isWide ? 44 : 26,
                  flexDirection: isWide ? "row" : "column",
                  alignItems: isWide ? "center" : "stretch",
                  justifyContent: "space-between",
                  gap: 28,
                }}
              >
                <View style={{ flex: 1.2 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      letterSpacing: 2,
                      color: veranda.brass,
                      textTransform: "uppercase",
                    }}
                  >
                    UTTARAYANA · JANUARY 14, 2027
                  </Text>
                  <Text
                    className="font-display font-bold"
                    style={{
                      fontSize: isWide ? 36 : 26,
                      lineHeight: isWide ? 44 : 34,
                      color: veranda.parchment,
                      marginTop: 10,
                    }}
                  >
                    Launching for Makara Sankranthi & Pongal
                  </Text>
                  <Text
                    style={{
                      fontSize: 15.5,
                      lineHeight: 25,
                      color: `${veranda.parchment}D0`,
                      marginTop: 12,
                      maxWidth: 580,
                    }}
                  >
                    Celebrate Bhogi (Jan 13), Makara Sankranthi (Jan 14), and Kanuma (Jan 15) with a
                    complete three-day Sampurna vidhi, Surya Arghya mantras, sweet pongal nivedana
                    guide, and printable-clean samagri list — free on Web, iOS, and Android.
                  </Text>
                </View>

                <View style={{ alignItems: isWide ? "flex-end" : "flex-start", gap: 12 }}>
                  <Pressable
                    onPress={() => onOpenAuth("signup")}
                    style={{
                      backgroundColor: veranda.marigold,
                      borderRadius: 999,
                      paddingHorizontal: 26,
                      paddingVertical: 15,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
                      Start free on pavitra.app
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                  </Pressable>
                  <Text style={{ fontSize: 12.5, color: `${veranda.parchment}AA` }}>
                    Installable on your phone right now as a PWA
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* ── How It Works (3 Quiet Steps) ──────────────────────────── */}
        <View
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setSectionY((prev) => ({ ...prev, how: y }));
          }}
          style={{
            paddingBottom: isWide ? 76 : 52,
          }}
        >
          <View style={wrapStyle}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                letterSpacing: 2,
                color: veranda.goldDark,
                textTransform: "uppercase",
              }}
            >
              HOW IT WORKS
            </Text>
            <Text
              className="font-display font-bold"
              style={{
                fontSize: isWide ? 32 : 25,
                lineHeight: isWide ? 40 : 32,
                color: veranda.teak,
                marginTop: 8,
              }}
            >
              Set up in under two minutes.
            </Text>

            <View
              style={{
                flexDirection: isMedium ? "row" : "column",
                gap: 20,
                marginTop: 28,
              }}
            >
              {STEPS.map((s) => (
                <View
                  key={s.step}
                  style={{
                    flex: 1,
                    backgroundColor: veranda.parchmentMuted,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: `${veranda.brass}38`,
                    padding: 22,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      backgroundColor: veranda.teak,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ color: veranda.brass, fontSize: 14, fontWeight: "700" }}>
                      {s.step}
                    </Text>
                  </View>
                  <Text
                    className="font-display font-bold"
                    style={{ fontSize: 20, color: veranda.teak, marginTop: 14 }}
                  >
                    {s.title}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14.5,
                      lineHeight: 22,
                      color: veranda.teakSubtle,
                      marginTop: 8,
                    }}
                  >
                    {s.body}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── Closing Invitation Band ───────────────────────────────── */}
        <View
          style={{
            backgroundColor: veranda.parchmentMuted,
            borderTopWidth: 1,
            borderColor: `${veranda.brass}40`,
            paddingVertical: isWide ? 64 : 44,
          }}
        >
          <View
            style={{
              ...wrapStyle,
              alignItems: "center",
            }}
          >
            <Image
              source={SAFFRON_ART}
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                borderWidth: 1.5,
                borderColor: veranda.brass,
              }}
            />
            <Text
              className="font-display font-bold"
              style={{
                fontSize: isWide ? 34 : 26,
                lineHeight: isWide ? 42 : 34,
                color: veranda.teak,
                textAlign: "center",
                marginTop: 18,
                maxWidth: 620,
              }}
            >
              Step onto your digital veranda today.
            </Text>
            <Text
              style={{
                fontSize: 15.5,
                lineHeight: 25,
                color: veranda.teakSubtle,
                textAlign: "center",
                marginTop: 10,
                maxWidth: 520,
              }}
            >
              Free to join for Makara Sankranthi. Access today's panchangam, sankalpam, festival
              vidhis, and family vault right from your browser — with iOS and Android apps arriving
              January 14.
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 12,
                marginTop: 24,
              }}
            >
              <Pressable
                onPress={() => onOpenAuth("signup")}
                style={{
                  backgroundColor: veranda.marigold,
                  borderRadius: 999,
                  paddingHorizontal: 28,
                  paddingVertical: 14,
                }}
              >
                <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
                  Create free account
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onOpenAuth("login")}
                style={{
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: `${veranda.brass}70`,
                  borderRadius: 999,
                  paddingHorizontal: 24,
                  paddingVertical: 14,
                }}
              >
                <Text style={{ color: veranda.teak, fontSize: 15, fontWeight: "600" }}>
                  Sign in
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* ── Footer (Carved Teak) ──────────────────────────────────── */}
        <View
          style={{
            backgroundColor: veranda.teak,
            borderTopWidth: 1,
            borderTopColor: `${veranda.brass}40`,
            paddingVertical: 32,
          }}
        >
          <View
            style={{
              ...wrapStyle,
              flexDirection: isMedium ? "row" : "column",
              alignItems: isMedium ? "center" : "flex-start",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <View>
              <Text className="font-display text-lg font-bold" style={{ color: veranda.brass }}>
                Pavitra · The Digital Veranda
              </Text>
              <Text style={{ color: `${veranda.parchment}88`, fontSize: 12.5, marginTop: 4 }}>
                © 2026–2027 Pavitra · support@pavitra.app
              </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 20 }}>
              <Pressable onPress={() => openPath("/privacy")}>
                <Text style={{ color: `${veranda.parchment}C4`, fontSize: 13 }}>Privacy Policy</Text>
              </Pressable>
              <Pressable onPress={() => openPath("/support")}>
                <Text style={{ color: `${veranda.parchment}C4`, fontSize: 13 }}>Support</Text>
              </Pressable>
              <Pressable onPress={() => openPath("/delete-account")}>
                <Text style={{ color: `${veranda.parchment}C4`, fontSize: 13 }}>Account Deletion</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
