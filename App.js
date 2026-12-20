import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Animated, Platform, SafeAreaView, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, TouchableOpacity, View
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const STORE_KEY = "shadow-monarch-v2";

const CATEGORIES = [
  { key: "UPSC", label: "UPSC", icon: "📚", color: "#60A5FA" },
  { key: "College", label: "College", icon: "🎓", color: "#22D3EE" },
  { key: "Data Analytics", label: "Data Analytics", icon: "💻", color: "#A78BFA" },
  { key: "Fitness", label: "Fitness", icon: "💪", color: "#34D399" },
  { key: "Namaz", label: "Namaz", icon: "🕌", color: "#F0ABFC" },
];

const ACTIVITIES = {
  UPSC: [
    { name: "Study", unit: "hours", xpKey: "UPSC_STUDY", defaultXp: 20, value: "1" },
    { name: "Revision", unit: "sessions", xpKey: "REVISION", defaultXp: 10, value: "1" },
    { name: "Mock Test", unit: "tests", xpKey: "MOCK_TEST", defaultXp: 20, value: "1" },
  ],
  College: [
    { name: "Study", unit: "hours", xpKey: "COLLEGE_STUDY", defaultXp: 20, value: "1" },
    { name: "Assignment", unit: "tasks", xpKey: "ASSIGNMENT", defaultXp: 15, value: "1" },
    { name: "Lecture", unit: "sessions", xpKey: "LECTURE", defaultXp: 10, value: "1" },
    { name: "Exam Preparation", unit: "sessions", xpKey: "REVISION", defaultXp: 10, value: "1" },
  ],
  "Data Analytics": [
    { name: "Study", unit: "hours", xpKey: "DA_STUDY", defaultXp: 20, value: "1" },
    { name: "Python Practice", unit: "sessions", xpKey: "DA_PRACTICE", defaultXp: 15, value: "1" },
    { name: "Excel Practice", unit: "sessions", xpKey: "DA_PRACTICE", defaultXp: 15, value: "1" },
    { name: "SQL Practice", unit: "sessions", xpKey: "DA_PRACTICE", defaultXp: 15, value: "1" },
    { name: "Power BI Practice", unit: "sessions", xpKey: "DA_PRACTICE", defaultXp: 15, value: "1" },
    { name: "Project", unit: "projects", xpKey: "PROJECT", defaultXp: 50, value: "1" },
  ],
  Fitness: [
    { name: "Workout", unit: "sessions", xpKey: "WORKOUT", defaultXp: 25, value: "1" },
    { name: "Walking", unit: "sessions", xpKey: "WALKING", defaultXp: 10, value: "1" },
    { name: "Cardio", unit: "sessions", xpKey: "WALKING", defaultXp: 10, value: "1" },
    { name: "Sports", unit: "sessions", xpKey: "SPORTS", defaultXp: 15, value: "1" },
  ],
  Namaz: [
    { name: "Fajr", unit: "prayers", xpKey: "NAMAZ", defaultXp: 10, value: "1" },
    { name: "Zuhr", unit: "prayers", xpKey: "NAMAZ", defaultXp: 10, value: "1" },
    { name: "Asr", unit: "prayers", xpKey: "NAMAZ", defaultXp: 10, value: "1" },
    { name: "Maghrib", unit: "prayers", xpKey: "NAMAZ", defaultXp: 10, value: "1" },
    { name: "Isha", unit: "prayers", xpKey: "NAMAZ", defaultXp: 10, value: "1" },
  ],
};

const DEFAULT_XP = {
  UPSC_STUDY: 20, COLLEGE_STUDY: 20, DA_STUDY: 20, REVISION: 10,
  MOCK_TEST: 20, ASSIGNMENT: 15, LECTURE: 10, DA_PRACTICE: 15,
  PROJECT: 50, WORKOUT: 25, WALKING: 10, SPORTS: 15, NAMAZ: 10,
};
const DEFAULT_TARGETS = {
  UPSC: 14, College: 5, "Data Analytics": 5, Revision: 3,
  Workout: 3, "Walking/Cardio": 2, Namaz: 35,
};

const dateKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const mondayOf = (d) => {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x;
};
const sameWeek = (a, b) => mondayOf(new Date(a)).getTime() === mondayOf(new Date(b)).getTime();
const rankFor = (xp) => xp >= 12001 ? "SHADOW MONARCH" : xp >= 8001 ? "S-RANK" : xp >= 5001 ? "A-RANK" : xp >= 3001 ? "B-RANK" : xp >= 1501 ? "C-RANK" : xp >= 501 ? "D-RANK" : "E-RANK";
const levelFor = (xp) => Math.floor(Math.max(0, xp) / 250) + 1;

export default function App() {
  const [entries, setEntries] = useState([]);
  const [profile, setProfile] = useState({ name: "Hunter" });
  const [xpConfig, setXpConfig] = useState(DEFAULT_XP);
  const [targets, setTargets] = useState(DEFAULT_TARGETS);
  const [customQuests, setCustomQuests] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("Home");
  const [category, setCategory] = useState("UPSC");
  const [activity, setActivity] = useState(ACTIVITIES.UPSC[0].name);
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [editingName, setEditingName] = useState("Hunter");
  const [customName, setCustomName] = useState("");
  const [customTarget, setCustomTarget] = useState("1");
  const [customPeriod, setCustomPeriod] = useState("daily");
  const [analyticsPeriod, setAnalyticsPeriod] = useState("Week");
  const levelAnim = useRef(new Animated.Value(1)).current;
  const lastAction = useRef({ key: "", at: 0 });

  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY).then((raw) => {
      if (raw) {
        try {
          const data = JSON.parse(raw);
          setEntries(Array.isArray(data.entries) ? data.entries : []);
          setProfile(data.profile || { name: "Hunter" });
          setXpConfig({ ...DEFAULT_XP, ...(data.xpConfig || {}) });
          setTargets({ ...DEFAULT_TARGETS, ...(data.targets || {}) });
          setCustomQuests(Array.isArray(data.customQuests) ? data.customQuests : []);
          setEditingName((data.profile && data.profile.name) || "Hunter");
        } catch (_) {
          setEntries([]);
        }
      } else {
        AsyncStorage.getItem("shadow-monarch-v1").then((legacyRaw) => {
          if (!legacyRaw) return;
          try {
            const legacyEntries = JSON.parse(legacyRaw);
            if (Array.isArray(legacyEntries)) setEntries(legacyEntries);
          } catch (_) {}
        }).catch(() => {});
      }
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(STORE_KEY, JSON.stringify({
        entries, profile, xpConfig, targets, customQuests, savedAt: new Date().toISOString(),
      })).catch(() => {});
    }
  }, [entries, profile, xpConfig, targets, customQuests, loaded]);

  const totalXP = entries.reduce((sum, entry) => sum + (Number(entry.xp) || 0), 0);
  const level = levelFor(totalXP);
  const levelBase = (level - 1) * 250;
  const levelProgress = Math.min((totalXP - levelBase) / 250, 1);
  const nextLevelXP = level * 250;
  const today = entries.filter((entry) => entry.date === dateKey());
  const todayXP = today.reduce((sum, entry) => sum + entry.xp, 0);
  const weekEntries = entries.filter((entry) => sameWeek(entry.date, new Date()));
  const weekXP = weekEntries.reduce((sum, entry) => sum + entry.xp, 0);

  useEffect(() => {
    levelAnim.setValue(0.88);
    Animated.spring(levelAnim, { toValue: 1, useNativeDriver: true, friction: 5 }).start();
  }, [level]);

  const activeDates = [...new Set(entries.map((entry) => entry.date))].sort();
  let streak = 0;
  let cursor = new Date();
  while (activeDates.includes(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const addActivity = () => {
    const selected = ACTIVITIES[category].find((item) => item.name === activity) ||
      { xpKey: "REVISION", defaultXp: 10, unit: "sessions" };
    const q = Number(quantity);
    if (!Number.isFinite(q) || q <= 0) {
      Alert.alert("Check quantity", "Enter a number greater than zero.");
      return;
    }
    const xpPerUnit = Number(xpConfig[selected.xpKey] ?? selected.defaultXp);
    const xp = Math.round(q * xpPerUnit);
    const actionKey = `${category}|${activity}|${q}|${quantity}`;
    const now = Date.now();
    if (lastAction.current.key === actionKey && now - lastAction.current.at < 1200) return;
    lastAction.current = { key: actionKey, at: now };

    if (category === "Namaz") {
      const existing = entries.find((entry) => entry.date === dateKey() && entry.category === "Namaz" && entry.activity === activity);
      if (existing) {
        Alert.alert("Already completed", `${activity} prayer is already marked for today.`);
        return;
      }
    }

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: dateKey(), category, activity, quantity: q, xp,
      note: note.trim(), createdAt: new Date().toISOString(),
    };
    setEntries((previous) => [entry, ...previous]);
    setQuantity("1"); setNote("");
    Alert.alert("Quest recorded", `+${xp} XP earned.`);
  };

  const togglePrayer = (prayer) => {
    const existing = entries.find((entry) => entry.date === dateKey() && entry.category === "Namaz" && entry.activity === prayer);
    if (existing) {
      Alert.alert("Unmark prayer?", `${prayer} will be removed from today's log.`, [
        { text: "Cancel", style: "cancel" },
        { text: "Unmark", style: "destructive", onPress: () => setEntries((previous) => previous.filter((entry) => entry.id !== existing.id)) },
      ]);
    } else {
      const selected = ACTIVITIES.Namaz.find((item) => item.name === prayer);
      const xp = Number(xpConfig.NAMAZ ?? selected.defaultXp);
      setEntries((previous) => [{
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        date: dateKey(), category: "Namaz", activity: prayer, quantity: 1, xp,
        note: "Daily prayer", createdAt: new Date().toISOString(),
      }, ...previous]);
    }
  };

  const removeEntry = (id) => Alert.alert("Delete entry?", "This will remove its XP from your totals.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: () => setEntries((previous) => previous.filter((entry) => entry.id !== id)) },
  ]);

  const addCustomQuest = () => {
    const target = Number(customTarget);
    if (!customName.trim() || !Number.isFinite(target) || target <= 0) {
      Alert.alert("Check quest", "Enter a name and target greater than zero.");
      return;
    }
    setCustomQuests((previous) => [...previous, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: customName.trim(), target, period: customPeriod,
    }]);
    setCustomName(""); setCustomTarget("1");
  };

  const completeCustomQuest = (quest) => {
    const actionKey = `custom|${quest.id}`;
    const now = Date.now();
    if (lastAction.current.key === actionKey && now - lastAction.current.at < 1200) return;
    lastAction.current = { key: actionKey, at: now };
    setEntries((previous) => [{
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: dateKey(), category: "Custom", activity: quest.name, quantity: 1,
      xp: 10, note: "Custom quest", customQuestId: quest.id,
      createdAt: new Date().toISOString(),
    }, ...previous]);
  };

  const exportBackup = async () => {
    try {
      const payload = JSON.stringify({ entries, profile, xpConfig, targets, customQuests, exportedAt: new Date().toISOString() }, null, 2);
      const path = `${FileSystem.documentDirectory}shadow-monarch-backup-${dateKey()}.json`;
      await FileSystem.writeAsStringAsync(path, payload);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(path, { mimeType: "application/json", dialogTitle: "Export Shadow Monarch backup" });
      else Alert.alert("Backup created", path);
    } catch (error) {
      Alert.alert("Backup failed", String(error.message || error));
    }
  };

  const importBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true });
      if (result.canceled) return;
      const payload = await FileSystem.readAsStringAsync(result.assets[0].uri);
      const data = JSON.parse(payload);
      if (!Array.isArray(data.entries)) throw new Error("This is not a valid Shadow Monarch backup.");
      Alert.alert("Restore backup?", "This replaces the current local profile and quest history.", [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => {
          setEntries(data.entries);
          setProfile(data.profile || { name: "Hunter" });
          setXpConfig({ ...DEFAULT_XP, ...(data.xpConfig || {}) });
          setTargets({ ...DEFAULT_TARGETS, ...(data.targets || {}) });
          setCustomQuests(Array.isArray(data.customQuests) ? data.customQuests : []);
          setEditingName((data.profile && data.profile.name) || "Hunter");
        }},
      ]);
    } catch (error) {
      Alert.alert("Restore failed", String(error.message || error));
    }
  };

  const categoryHours = (arr, categoryKey) => arr.filter((entry) => entry.category === categoryKey)
    .reduce((sum, entry) => sum + (entry.activity === "Study" ? entry.quantity : 0), 0);
  const weekStats = {
    upsc: categoryHours(weekEntries, "UPSC"), college: categoryHours(weekEntries, "College"),
    data: categoryHours(weekEntries, "Data Analytics"),
    workouts: weekEntries.filter((entry) => entry.activity === "Workout").reduce((sum, entry) => sum + entry.quantity, 0),
    walking: weekEntries.filter((entry) => ["Walking", "Cardio"].includes(entry.activity)).reduce((sum, entry) => sum + entry.quantity, 0),
    namaz: weekEntries.filter((entry) => entry.category === "Namaz").length,
  };
  const prayerCount = weekEntries.filter((entry) => entry.category === "Namaz").length;
  const weeklyGoalPercent = Math.round((weekStats.upsc / (targets.UPSC || 14) + weekStats.college / (targets.College || 5) +
    weekStats.data / (targets["Data Analytics"] || 5) + weekStats.workouts / (targets.Workout || 3) +
    weekStats.walking / (targets["Walking/Cardio"] || 2) + prayerCount / (targets.Namaz || 35)) / 6 * 100);

  const achievements = [
    { name: "First Quest", met: entries.length >= 1, detail: "Complete your first activity", icon: "⚔️" },
    { name: "1,000 XP", met: totalXP >= 1000, detail: "Earn 1,000 total XP", icon: "⭐" },
    { name: "Seven-Day Consistency", met: streak >= 7, detail: "Maintain a 7-day streak", icon: "🔥" },
    { name: "10 Workouts", met: entries.filter((e) => e.activity === "Workout").length >= 10, detail: "Complete 10 workouts", icon: "🏋️" },
    { name: "50 Study Hours", met: entries.filter((e) => e.category === "UPSC" && e.activity === "Study").reduce((s, e) => s + e.quantity, 0) >= 50, detail: "Study UPSC for 50 hours", icon: "📖" },
    { name: "100 Prayers", met: entries.filter((e) => e.category === "Namaz").length >= 100, detail: "Record 100 Namaz prayers", icon: "🕌" },
  ];

  const saveName = () => {
    const name = editingName.trim();
    if (!name) return;
    setProfile({ name });
  };

  const resetData = () => Alert.alert("Reset all progress?", "This permanently deletes all local entries, quests and settings.", [
    { text: "Cancel", style: "cancel" },
    { text: "Reset", style: "destructive", onPress: () => {
      setEntries([]); setProfile({ name: "Hunter" }); setXpConfig(DEFAULT_XP);
      setTargets(DEFAULT_TARGETS); setCustomQuests([]); setEditingName("Hunter");
    }},
  ]);

  const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;
  const Section = ({ title, right, children }) => (
    <View style={styles.section}>
      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{title}</Text>{right ? <Text style={styles.sectionRight}>{right}</Text> : null}</View>
      {children}
    </View>
  );

  const renderHome = () => (
    <>
      <Animated.View style={[styles.hero, { transform: [{ scale: levelAnim }] }]}>
        <View style={styles.heroTop}>
          <View><Text style={styles.kicker}>HUNTER STATUS</Text><Text style={styles.heroName}>{profile.name}</Text></View>
          <View style={styles.rankBadge}><Text style={styles.rankText}>{rankFor(totalXP)}</Text></View>
        </View>
        <View style={styles.levelRow}>
          <Text style={styles.levelText}>LEVEL {level}</Text>
          <Text style={styles.xpText}>{totalXP.toLocaleString()} TOTAL XP</Text>
        </View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${levelProgress * 100}%` }]} /></View>
        <Text style={styles.progressLabel}>{Math.max(0, nextLevelXP - totalXP)} XP to Level {level + 1}</Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}><Text style={styles.statNumber}>{todayXP}</Text><Text style={styles.statLabel}>TODAY XP</Text></View>
          <View style={styles.heroStat}><Text style={styles.statNumber}>{weekXP}</Text><Text style={styles.statLabel}>THIS WEEK</Text></View>
          <View style={styles.heroStat}><Text style={styles.statNumber}>{streak}</Text><Text style={styles.statLabel}>DAY STREAK</Text></View>
        </View>
      </Animated.View>

      <Section title="TODAY'S PROGRESS" right={`${today.length} QUESTS`}>
        <Card>
          <View style={styles.dailyRow}>
            <View style={styles.progressRing}><Text style={styles.progressRingText}>{Math.min(100, Math.round(todayXP / 250 * 100))}%</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Daily XP Goal</Text>
              <Text style={styles.muted}>{todayXP} / 250 XP</Text>
            </View>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(todayXP / 250, 1) * 100}%` }]} /></View>
        </Card>
      </Section>

      <Section title="WEEKLY QUESTS" right={`${weeklyGoalPercent}%`}>
        {[
          ["UPSC", weekStats.upsc, targets.UPSC, "hours"],
          ["College", weekStats.college, targets.College, "hours"],
          ["Data Analytics", weekStats.data, targets["Data Analytics"], "hours"],
          ["Workout", weekStats.workouts, targets.Workout, "sessions"],
          ["Walking/Cardio", weekStats.walking, targets["Walking/Cardio"], "sessions"],
          ["Namaz", prayerCount, targets.Namaz, "prayers"],
        ].map(([label, actual, target, unit]) => (
          <Card key={label} style={styles.questCard}>
            <View style={styles.questTop}><Text style={styles.questName}>{label}</Text><Text style={styles.questValue}>{actual} / {target} {unit}</Text></View>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(actual / target, 1) * 100}%` }]} /></View>
          </Card>
        ))}
      </Section>

      {customQuests.length > 0 && (
        <Section title="CUSTOM QUESTS">
          {customQuests.map((quest) => {
            const relevant = entries.filter((entry) => entry.customQuestId === quest.id);
            const periodEntries = quest.period === "daily" ? relevant.filter((entry) => entry.date === dateKey()) : relevant.filter((entry) => sameWeek(entry.date, new Date()));
            const progress = periodEntries.length;
            return <Card key={quest.id} style={styles.questCard}>
              <View style={styles.questTop}><Text style={styles.questName}>{quest.name}</Text><Text style={styles.questValue}>{progress} / {quest.target}</Text></View>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(progress / quest.target, 1) * 100}%` }]} /></View>
            </Card>;
          })}
        </Section>
      )}
    </>
  );

  const renderQuests = () => {
    const prayerToday = (prayer) => entries.some((entry) => entry.date === dateKey() && entry.category === "Namaz" && entry.activity === prayer);
    return <>
      <Text style={styles.pageIntro}>Log an activity once, then keep moving. Categories and XP are configurable in Settings.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
        {CATEGORIES.map((item) => (
          <TouchableOpacity key={item.key} onPress={() => {
            setCategory(item.key); setActivity(ACTIVITIES[item.key][0].name); setQuantity(ACTIVITIES[item.key][0].value);
          }} style={[styles.categoryChip, category === item.key && { borderColor: item.color, backgroundColor: "#13294A" }]}>
            <Text style={styles.categoryChipIcon}>{item.icon}</Text><Text style={[styles.categoryChipText, category === item.key && { color: item.color }]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {category === "Namaz" ? (
        <Section title="TODAY'S PRAYERS" right={`${entries.filter((e) => e.date === dateKey() && e.category === "Namaz").length}/5`}>
          {ACTIVITIES.Namaz.map((item) => (
            <TouchableOpacity key={item.name} onPress={() => togglePrayer(item.name)}>
              <Card style={[styles.prayerRow, prayerToday(item.name) && styles.prayerDone]}>
                <View><Text style={styles.prayerName}>{item.name}</Text><Text style={styles.muted}>{prayerToday(item.name) ? "Completed" : "Tap to mark completed"}</Text></View>
                <Text style={styles.prayerCheck}>{prayerToday(item.name) ? "✓" : "+"}</Text>
              </Card>
            </TouchableOpacity>
          ))}
        </Section>
      ) : (
        <Card>
          <Text style={styles.label}>ACTIVITY</Text>
          <View style={styles.optionGrid}>
            {ACTIVITIES[category].map((item) => (
              <TouchableOpacity key={item.name} onPress={() => { setActivity(item.name); setQuantity(item.value); }} style={[styles.option, activity === item.name && styles.optionSelected]}>
                <Text style={[styles.optionText, activity === item.name && styles.optionTextSelected]}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>QUANTITY ({ACTIVITIES[category].find((item) => item.name === activity)?.unit || "units"})</Text>
          <TextInput value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" style={styles.input} />
          <Text style={styles.label}>NOTE (OPTIONAL)</Text>
          <TextInput value={note} onChangeText={setNote} style={styles.input} placeholder="What did you complete?" placeholderTextColor="#64748B" />
          <View style={styles.rewardBox}>
            <Text style={styles.rewardLabel}>XP REWARD</Text>
            <Text style={styles.rewardValue}>+{Math.round((Number(quantity) || 0) * Number(xpConfig[ACTIVITIES[category].find((item) => item.name === activity)?.xpKey] ?? 10))} XP</Text>
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={addActivity}><Text style={styles.primaryButtonText}>＋ COMPLETE QUEST</Text></TouchableOpacity>
        </Card>
      )}

      <Section title="CUSTOM QUESTS">
        {customQuests.length === 0 && <Card><Text style={styles.muted}>No custom quests yet. Create one in Settings.</Text></Card>}
        {customQuests.map((quest) => (
          <Card key={quest.id} style={styles.customQuestRow}>
            <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{quest.name}</Text><Text style={styles.muted}>{quest.period} target: {quest.target}</Text></View>
            <TouchableOpacity style={styles.smallButton} onPress={() => completeCustomQuest(quest)}><Text style={styles.smallButtonText}>COMPLETE</Text></TouchableOpacity>
          </Card>
        ))}
      </Section>
    </>;
  };

  const periodEntries = (period) => {
    if (period === "Month") return entries.filter((entry) => entry.date.slice(0, 7) === dateKey().slice(0, 7));
    if (period === "Year") return entries.filter((entry) => entry.date.slice(0, 4) === dateKey().slice(0, 4));
    return entries.filter((entry) => sameWeek(entry.date, new Date()));
  };

  const renderAnalytics = () => {
    const data = periodEntries(analyticsPeriod);
    const xp = data.reduce((sum, entry) => sum + entry.xp, 0);
    const uniqueDays = new Set(data.map((entry) => entry.date)).size;
    const denominator = analyticsPeriod === "Month" ? 30 : analyticsPeriod === "Year" ? 365 : 7;
    const average = Math.round(xp / Math.max(uniqueDays || 1, 1));
    const categories = CATEGORIES.map((item) => ({
      ...item,
      xp: data.filter((entry) => entry.category === item.key).reduce((sum, entry) => sum + entry.xp, 0),
      count: data.filter((entry) => entry.category === item.key).length,
    }));
    const maxXP = Math.max(1, ...categories.map((item) => item.xp));
    const monthly = Array.from({ length: 12 }, (_, month) => {
      const prefix = `${dateKey().slice(0, 4)}-${String(month + 1).padStart(2, "0")}`;
      return entries.filter((entry) => entry.date.startsWith(prefix)).reduce((sum, entry) => sum + entry.xp, 0);
    });
    return <>
      <Text style={styles.pageIntro}>Track your consistency and category performance.</Text>
      <View style={styles.segmentRow}>
        {["Week", "Month", "Year"].map((period) => (
          <TouchableOpacity key={period} onPress={() => setAnalyticsPeriod(period)} style={[styles.segment, analyticsPeriod === period && styles.segmentActive]}>
            <Text style={[styles.segmentText, analyticsPeriod === period && styles.segmentTextActive]}>{period}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Card>
        <Text style={styles.bigNumber}>{xp.toLocaleString()} XP</Text>
        <Text style={styles.muted}>{analyticsPeriod === "Week" ? "Selected week" : `Selected ${analyticsPeriod.toLowerCase()}`}</Text>
        <View style={styles.metricGrid}>
          <View style={styles.metric}><Text style={styles.metricNumber}>{average}</Text><Text style={styles.metricLabel}>AVG XP / ACTIVE DAY</Text></View>
          <View style={styles.metric}><Text style={styles.metricNumber}>{uniqueDays}</Text><Text style={styles.metricLabel}>ACTIVE DAYS</Text></View>
        </View>
      </Card>
      <Section title="CATEGORY XP">
        {categories.map((item) => (
          <Card key={item.key} style={styles.chartCard}>
            <View style={styles.questTop}><Text style={styles.questName}>{item.icon} {item.label}</Text><Text style={styles.questValue}>{item.xp} XP</Text></View>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { backgroundColor: item.color, width: `${item.xp / maxXP * 100}%` }]} /></View>
          </Card>
        ))}
      </Section>
      {analyticsPeriod === "Year" && (
        <Section title="MONTHLY PERFORMANCE">
          <Card style={styles.chartCard}>
            {monthly.map((value, index) => (
              <View key={index} style={styles.monthRow}>
                <Text style={styles.monthName}>{["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][index]}</Text>
                <View style={styles.monthTrack}><View style={[styles.monthFill, { width: `${Math.min(value / Math.max(1, ...monthly), 1) * 100}%` }]} /></View>
                <Text style={styles.monthValue}>{value}</Text>
              </View>
            ))}
          </Card>
        </Section>
      )}
    </>;
  };

  const renderHistory = () => (
    <>
      <Section title="ACHIEVEMENTS" right={`${achievements.filter((item) => item.met).length}/${achievements.length}`}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {achievements.map((item) => (
            <Card key={item.name} style={[styles.badgeCard, item.met && styles.badgeUnlocked]}>
              <Text style={styles.badgeIcon}>{item.icon}</Text><Text style={styles.badgeName}>{item.name}</Text>
              <Text style={styles.badgeDetail}>{item.detail}</Text><Text style={[styles.badgeStatus, item.met && styles.badgeStatusMet]}>{item.met ? "UNLOCKED" : "LOCKED"}</Text>
            </Card>
          ))}
        </ScrollView>
      </Section>
      <Section title="ACTIVITY HISTORY" right={`${entries.length} ENTRIES`}>
        {entries.length === 0 && <Card><Text style={styles.muted}>Completed quests will appear here.</Text></Card>}
        {entries.map((entry) => (
          <TouchableOpacity key={entry.id} onLongPress={() => removeEntry(entry.id)}>
            <Card style={styles.entryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryTitle}>{entry.date} · {entry.category}</Text>
                <Text style={styles.entryActivity}>{entry.activity} · {entry.quantity}</Text>
                {entry.note ? <Text style={styles.muted}>{entry.note}</Text> : null}
              </View>
              <Text style={styles.entryXP}>+{entry.xp} XP</Text>
            </Card>
          </TouchableOpacity>
        ))}
        <Text style={styles.hint}>Long press an entry to delete it.</Text>
      </Section>
    </>
  );

  const renderSettings = () => (
    <>
      <Section title="PROFILE">
        <Card>
          <Text style={styles.label}>HUNTER NAME</Text>
          <TextInput value={editingName} onChangeText={setEditingName} style={styles.input} />
          <TouchableOpacity style={styles.secondaryButton} onPress={saveName}><Text style={styles.secondaryButtonText}>SAVE PROFILE</Text></TouchableOpacity>
        </Card>
      </Section>
      <Section title="XP CONFIGURATION">
        <Card>
          {Object.entries(xpConfig).map(([key, value]) => (
            <View key={key} style={styles.settingRow}>
              <Text style={styles.settingName}>{key.replace(/_/g, " ")}</Text>
              <TextInput value={String(value)} keyboardType="decimal-pad" onChangeText={(text) => setXpConfig((previous) => ({ ...previous, [key]: Number(text) || 0 }))} style={styles.settingInput} />
            </View>
          ))}
        </Card>
      </Section>
      <Section title="WEEKLY TARGETS">
        <Card>
          {Object.entries(targets).map(([key, value]) => (
            <View key={key} style={styles.settingRow}>
              <Text style={styles.settingName}>{key}</Text>
              <TextInput value={String(value)} keyboardType="decimal-pad" onChangeText={(text) => setTargets((previous) => ({ ...previous, [key]: Number(text) || 0 }))} style={styles.settingInput} />
            </View>
          ))}
        </Card>
      </Section>
      <Section title="CREATE CUSTOM QUEST">
        <Card>
          <Text style={styles.label}>QUEST NAME</Text>
          <TextInput value={customName} onChangeText={setCustomName} style={styles.input} placeholder="Read a chapter" placeholderTextColor="#64748B" />
          <View style={styles.settingRow}>
            <Text style={styles.settingName}>Target</Text>
            <TextInput value={customTarget} onChangeText={setCustomTarget} keyboardType="decimal-pad" style={styles.settingInput} />
          </View>
          <View style={styles.segmentRow}>
            {["daily", "weekly"].map((period) => (
              <TouchableOpacity key={period} onPress={() => setCustomPeriod(period)} style={[styles.segment, customPeriod === period && styles.segmentActive]}>
                <Text style={[styles.segmentText, customPeriod === period && styles.segmentTextActive]}>{period}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.secondaryButton} onPress={addCustomQuest}><Text style={styles.secondaryButtonText}>ADD QUEST</Text></TouchableOpacity>
          {customQuests.map((quest) => (
            <View key={quest.id} style={styles.settingRow}>
              <Text style={styles.settingName}>{quest.name}</Text>
              <TouchableOpacity onPress={() => setCustomQuests((previous) => previous.filter((item) => item.id !== quest.id))}><Text style={styles.deleteText}>DELETE</Text></TouchableOpacity>
            </View>
          ))}
        </Card>
      </Section>
      <Section title="LOCAL DATA">
        <Card>
          <TouchableOpacity style={styles.secondaryButton} onPress={exportBackup}><Text style={styles.secondaryButtonText}>EXPORT BACKUP</Text></TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={importBackup}><Text style={styles.secondaryButtonText}>RESTORE BACKUP</Text></TouchableOpacity>
          <TouchableOpacity style={styles.resetButton} onPress={resetData}><Text style={styles.resetText}>RESET ALL DATA</Text></TouchableOpacity>
        </Card>
      </Section>
    </>
  );

  if (!loaded) {
    return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" /><View style={styles.loading}><Text style={styles.loadingText}>ARISING...</Text></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#070B14" />
      <View style={styles.topBar}>
        <View><Text style={styles.appEyebrow}>ARISE. LEVEL UP. REPEAT.</Text><Text style={styles.appName}>SHADOW <Text style={styles.accent}>MONARCH</Text></Text></View>
        <View style={styles.orb}><Text style={styles.orbText}>✦</Text></View>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === "Home" ? renderHome() : tab === "Quests" ? renderQuests() : tab === "Analytics" ? renderAnalytics() : tab === "History" ? renderHistory() : renderSettings()}
      </ScrollView>
      <View style={styles.nav}>
        {[["Home", "⌂"], ["Quests", "＋"], ["Analytics", "▥"], ["History", "◷"], ["Settings", "⚙"]].map(([name, icon]) => (
          <TouchableOpacity key={name} onPress={() => setTab(name)} style={styles.navItem}>
            <Text style={[styles.navIcon, tab === name && styles.navActive]}>{icon}</Text>
            <Text style={[styles.navText, tab === name && styles.navActive]}>{name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070B14", paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { color: "#60A5FA", fontWeight: "900", letterSpacing: 3 },
  topBar: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#17243A" },
  appEyebrow: { fontSize: 9, letterSpacing: 1.7, color: "#7D91B2", fontWeight: "700" },
  appName: { fontSize: 20, fontWeight: "900", letterSpacing: 1.2, color: "#F8FAFC", marginTop: 3 },
  accent: { color: "#60A5FA" },
  orb: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#10264A", borderWidth: 1, borderColor: "#3B82F6", alignItems: "center", justifyContent: "center" },
  orbText: { fontSize: 20, color: "#BFDBFE" },
  content: { padding: 16, paddingBottom: 36 },
  hero: { backgroundColor: "#101D34", borderWidth: 1, borderColor: "#244B7A", borderRadius: 18, padding: 17, marginBottom: 20 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  kicker: { color: "#8EBEFF", fontSize: 10, letterSpacing: 2, fontWeight: "800" },
  heroName: { color: "#F8FAFC", fontSize: 20, fontWeight: "900", marginTop: 3 },
  rankBadge: { backgroundColor: "#13294A", borderWidth: 1, borderColor: "#60A5FA", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6 },
  rankText: { color: "#93C5FD", fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  levelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, marginBottom: 8 },
  levelText: { fontSize: 13, color: "#BFDBFE", fontWeight: "800" },
  xpText: { fontSize: 10, color: "#94A3B8", letterSpacing: 1, fontWeight: "700" },
  progressTrack: { height: 8, backgroundColor: "#26364E", borderRadius: 8, overflow: "hidden", marginTop: 7 },
  progressFill: { height: "100%", backgroundColor: "#60A5FA", borderRadius: 8 },
  progressLabel: { fontSize: 10, color: "#8EA2C1", marginTop: 7 },
  heroStats: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#263B59", marginTop: 15, paddingTop: 13 },
  heroStat: { minWidth: 78 },
  statNumber: { fontSize: 21, fontWeight: "900", color: "#F8FAFC" },
  statLabel: { fontSize: 8, color: "#8EA2C1", letterSpacing: 0.8, marginTop: 3 },
  section: { marginTop: 7, marginBottom: 10 },
  sectionHead: { marginBottom: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 12, fontWeight: "900", color: "#DCEBFF", letterSpacing: 1.4 },
  sectionRight: { fontSize: 9, color: "#60A5FA", fontWeight: "900", letterSpacing: 1 },
  card: { backgroundColor: "#101827", borderWidth: 1, borderColor: "#1E2B40", borderRadius: 14, padding: 14, marginBottom: 9 },
  dailyRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  progressRing: { width: 56, height: 56, borderRadius: 28, borderWidth: 5, borderColor: "#60A5FA", alignItems: "center", justifyContent: "center", marginRight: 12 },
  progressRingText: { color: "#BFDBFE", fontWeight: "900", fontSize: 12 },
  cardTitle: { color: "#E5EDF9", fontSize: 13, fontWeight: "800" },
  muted: { color: "#8FA0B9", fontSize: 11, marginTop: 4 },
  questCard: { paddingVertical: 11 },
  questTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  questName: { color: "#E5EDF9", fontSize: 12, fontWeight: "800" },
  questValue: { color: "#9FB0C9", fontSize: 10 },
  pageIntro: { color: "#9AABC3", fontSize: 12, lineHeight: 18, marginBottom: 12 },
  categoryRow: { gap: 8, paddingBottom: 10 },
  categoryChip: { width: 112, height: 58, borderWidth: 1, borderColor: "#25344B", borderRadius: 12, backgroundColor: "#0B1220", alignItems: "center", justifyContent: "center" },
  categoryChipIcon: { fontSize: 17 },
  categoryChipText: { color: "#DCE7F7", fontSize: 9, fontWeight: "800", marginTop: 3, textAlign: "center" },
  label: { fontSize: 10, color: "#8FA6C7", fontWeight: "800", letterSpacing: 1.2, marginTop: 10, marginBottom: 7 },
  optionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: { borderWidth: 1, borderColor: "#25344B", borderRadius: 9, backgroundColor: "#0B1220", paddingHorizontal: 11, paddingVertical: 9, marginBottom: 2 },
  optionSelected: { borderColor: "#60A5FA", backgroundColor: "#13294A" },
  optionText: { color: "#B7C4D8", fontSize: 11, fontWeight: "700" },
  optionTextSelected: { color: "#93C5FD" },
  input: { backgroundColor: "#0A1220", borderWidth: 1, borderColor: "#26364E", borderRadius: 10, color: "#F8FAFC", paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  rewardBox: { backgroundColor: "#10264A", borderRadius: 11, padding: 12, marginTop: 13, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rewardLabel: { fontSize: 10, color: "#9FC5FF", fontWeight: "800", letterSpacing: 1 },
  rewardValue: { fontSize: 18, color: "#7DB7FF", fontWeight: "900" },
  primaryButton: { backgroundColor: "#2563EB", borderRadius: 11, padding: 14, alignItems: "center", marginTop: 12 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  prayerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  prayerDone: { borderColor: "#2563EB", backgroundColor: "#10264A" },
  prayerName: { color: "#E5EDF9", fontSize: 14, fontWeight: "800" },
  prayerCheck: { color: "#60A5FA", fontSize: 24, fontWeight: "900" },
  customQuestRow: { flexDirection: "row", alignItems: "center" },
  smallButton: { backgroundColor: "#2563EB", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 9 },
  smallButtonText: { color: "#FFFFFF", fontSize: 9, fontWeight: "900" },
  segmentRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  segment: { flex: 1, borderWidth: 1, borderColor: "#26364E", borderRadius: 9, paddingVertical: 9, alignItems: "center", backgroundColor: "#0B1220" },
  segmentActive: { borderColor: "#60A5FA", backgroundColor: "#13294A" },
  segmentText: { color: "#8FA0B9", fontSize: 11, fontWeight: "800" },
  segmentTextActive: { color: "#93C5FD" },
  bigNumber: { fontSize: 27, color: "#7DB7FF", fontWeight: "900", marginBottom: 4 },
  metricGrid: { flexDirection: "row", gap: 8, marginTop: 13 },
  metric: { flex: 1, backgroundColor: "#0B1220", borderRadius: 10, padding: 10 },
  metricNumber: { color: "#F8FAFC", fontSize: 18, fontWeight: "900" },
  metricLabel: { color: "#7D91B2", fontSize: 8, marginTop: 3 },
  chartCard: { paddingVertical: 10 },
  monthRow: { flexDirection: "row", alignItems: "center", marginVertical: 4 },
  monthName: { width: 34, color: "#B7C4D8", fontSize: 9 },
  monthTrack: { flex: 1, height: 7, backgroundColor: "#26364E", borderRadius: 7, overflow: "hidden" },
  monthFill: { height: "100%", backgroundColor: "#60A5FA" },
  monthValue: { width: 36, textAlign: "right", color: "#93C5FD", fontSize: 9 },
  badgeCard: { width: 150, minHeight: 155, marginRight: 8, opacity: 0.65 },
  badgeUnlocked: { borderColor: "#2563EB", opacity: 1 },
  badgeIcon: { fontSize: 26 },
  badgeName: { color: "#E5EDF9", fontSize: 12, fontWeight: "900", marginTop: 8 },
  badgeDetail: { color: "#8FA0B9", fontSize: 10, lineHeight: 15, marginTop: 5, flex: 1 },
  badgeStatus: { color: "#64748B", fontSize: 8, fontWeight: "900", letterSpacing: 1, marginTop: 8 },
  badgeStatusMet: { color: "#60A5FA" },
  entryRow: { flexDirection: "row", alignItems: "center" },
  entryTitle: { color: "#8FA6C7", fontSize: 9, fontWeight: "800" },
  entryActivity: { color: "#E5EDF9", fontSize: 13, fontWeight: "800", marginTop: 4 },
  entryXP: { color: "#6EE7B7", fontSize: 13, fontWeight: "900", marginLeft: 8 },
  hint: { fontSize: 10, color: "#71829B", textAlign: "center", marginTop: 5 },
  secondaryButton: { backgroundColor: "#10264A", borderWidth: 1, borderColor: "#2563EB", borderRadius: 10, alignItems: "center", padding: 12, marginTop: 9 },
  secondaryButtonText: { color: "#93C5FD", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  settingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#1E2B40", paddingVertical: 7 },
  settingName: { color: "#CBD5E1", fontSize: 11, flex: 1 },
  settingInput: { width: 70, backgroundColor: "#0A1220", borderWidth: 1, borderColor: "#26364E", borderRadius: 8, color: "#F8FAFC", textAlign: "center", paddingVertical: 7 },
  deleteText: { color: "#FCA5A5", fontSize: 9, fontWeight: "900" },
  resetButton: { borderWidth: 1, borderColor: "#7F1D1D", padding: 12, borderRadius: 10, alignItems: "center", marginTop: 11 },
  resetText: { color: "#FCA5A5", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  nav: { height: 64, backgroundColor: "#0B1220", borderTopWidth: 1, borderTopColor: "#1C2B42", flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  navItem: { alignItems: "center", justifyContent: "center", minWidth: 58 },
  navIcon: { fontSize: 18, color: "#71829B" },
  navText: { fontSize: 8, color: "#71829B", marginTop: 2, fontWeight: "700" },
  navActive: { color: "#60A5FA" },
});
