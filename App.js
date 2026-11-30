
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Pressable,
  StatusBar,
  SafeAreaView,
  StyleSheet,
  Alert,
} from 'react-native';

import * as DocumentPicker from 'expo-document-picker';
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  setAudioModeAsync,
} from 'expo-audio';

const C = {
  bg: '#09090D',
  card: '#191923',
  purple: '#A78BFA',
  white: '#FFFFFF',
  muted: '#9292A1',
};

export default function App() {
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState('Home');
  const [tracks, setTracks] = useState([]);
  const [current, setCurrent] = useState(0);
  const [hasTrack, setHasTrack] = useState(false);
  const [fullPlayer, setFullPlayer] = useState(false);
  const [barWidth, setBarWidth] = useState(1);

  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  const track = tracks[current];

  useEffect(() => {
    const timer = setTimeout(() => setSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (status.didJustFinish && tracks.length > 1) {
      nextTrack();
    }
  }, [status.didJustFinish]);

  const formatTime = (seconds = 0) => {
    const value = Math.floor(seconds);
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  };

  const chooseMusic = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const newTracks = result.assets.map((file, index) => ({
        id: `${Date.now()}-${index}`,
        name: file.name.replace(/\.[^/.]+$/, ''),
        filename: file.name,
        uri: file.uri,
      }));

      setTracks(old => {
        const existing = new Set(old.map(item => item.uri));
        return [...old, ...newTracks.filter(item => !existing.has(item.uri))];
      });

      Alert.alert(
        'SONORA',
        `${newTracks.length} file musik berhasil ditambahkan ke daftar.`
      );
    } catch (error) {
      Alert.alert('Gagal membuka file', String(error));
    }
  };

  const playTrack = (index) => {
    const selected = tracks[index];
    if (!selected) return;

    setCurrent(index);
    setHasTrack(true);
    setFullPlayer(true);

    try {
      player.replace(selected.uri);
      player.setActiveForLockScreen(true, {
        title: selected.name,
        artist: 'Local Music',
        albumTitle: 'SONORA Library',
      });
      player.play();
    } catch (error) {
      Alert.alert('Gagal memutar lagu', String(error));
    }
  };

  const togglePlay = () => {
    if (!hasTrack) {
      if (tracks.length > 0) playTrack(0);
      else chooseMusic();
      return;
    }

    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
  };

  const nextTrack = () => {
    if (tracks.length === 0) return;
    const next = (current + 1) % tracks.length;
    playTrack(next);
  };

  const previousTrack = () => {
    if (tracks.length === 0) return;

    if (status.currentTime > 3) {
      player.seekTo(0);
      return;
    }

    const previous = (current - 1 + tracks.length) % tracks.length;
    playTrack(previous);
  };

  const seekToPosition = (event) => {
    if (!status.duration || !barWidth) return;

    const x = event.nativeEvent.locationX;
    const percentage = Math.max(0, Math.min(1, x / barWidth));
    player.seekTo(percentage * status.duration);
  };

  const removeTrack = (id) => {
    const index = tracks.findIndex(item => item.id === id);
    const updated = tracks.filter(item => item.id !== id);

    if (updated.length === 0) {
      player.pause();
      player.replace(null);
      player.clearLockScreenControls();
      setHasTrack(false);
      setTracks([]);
      setCurrent(0);
      return;
    }

    if (index === current) {
      player.pause();
      setTracks(updated);
      setCurrent(0);
      setHasTrack(false);
    } else {
      setTracks(updated);
      if (index < current) setCurrent(current - 1);
    }
  };

  const Header = () => (
    <View style={styles.header}>
      <View>
        <Text style={styles.logo}>SONORA</Text>
        <Text style={styles.tagline}>MUSIC FOR YOUR MOMENTS</Text>
      </View>
      <View style={styles.avatar}>
        <Text style={{ color: 'white', fontWeight: 'bold' }}>S</Text>
      </View>
    </View>
  );

  const SongRow = ({ item, index }) => (
    <TouchableOpacity
      style={styles.songRow}
      onPress={() => playTrack(index)}
      onLongPress={() => {
        Alert.alert('Hapus lagu?', item.filename, [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: () => removeTrack(item.id),
          },
        ]);
      }}
    >
      <View style={styles.songArt}>
        <Text style={{ color: C.purple, fontSize: 25 }}>♫</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.songTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.songArtist}>Local Music</Text>
      </View>

      <Text style={styles.more}>•••</Text>
    </TouchableOpacity>
  );

  if (splash) {
    return (
      <SafeAreaView style={styles.splash}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <View style={styles.splashCenter}>
          <View style={styles.splashIcon}>
            <Text style={{ fontSize: 36, color: 'white' }}>♫</Text>
          </View>
          <Text style={styles.splashLogo}>SONORA</Text>
          <Text style={styles.splashTag}>MUSIC FOR YOUR MOMENTS</Text>
        </View>
        <View style={styles.credit}>
          <Text style={styles.creditText}>Created by @rangn13</Text>
          <Text style={styles.creditSmall}>SONORA MUSIC PLAYER</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (fullPlayer && hasTrack && track) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />

        <View style={styles.playerHeader}>
          <TouchableOpacity onPress={() => setFullPlayer(false)}>
            <Text style={styles.back}>⌄</Text>
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.nowLabel}>NOW PLAYING</Text>
            <Text style={styles.nowSub}>SONORA PLAYER</Text>
          </View>
          <Text style={styles.more}>♫</Text>
        </View>

        <View style={styles.playerContent}>
          <View style={styles.bigArt}>
            <Text style={styles.bigMusicIcon}>♫</Text>
            <Text style={styles.bigArtLabel}>SONORA</Text>
          </View>

          <View style={styles.trackInfo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bigTitle} numberOfLines={1}>
                {track.name}
              </Text>
              <Text style={styles.bigArtist}>Local Music</Text>
            </View>
            <Text style={styles.heart}>♡</Text>
          </View>

          <View style={styles.progressArea}>
            <Pressable
              style={styles.progressBar}
              onLayout={event => setBarWidth(event.nativeEvent.layout.width)}
              onPress={seekToPosition}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      status.duration > 0
                        ? (status.currentTime / status.duration) * 100
                        : 0
                    }%`,
                  },
                ]}
              />
              <View
                style={[
                  styles.progressDot,
                  {
                    left: `${
                      status.duration > 0
                        ? (status.currentTime / status.duration) * 100
                        : 0
                    }%`,
                  },
                ]}
              />
            </Pressable>

            <View style={styles.timeRow}>
              <Text style={styles.timeText}>
                {formatTime(status.currentTime)}
              </Text>
              <Text style={styles.timeText}>
                {formatTime(status.duration)}
              </Text>
            </View>
          </View>

          <View style={styles.controls}>
            <TouchableOpacity onPress={previousTrack}>
              <Text style={styles.skip}>|◀</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.playButton}
              onPress={togglePlay}
            >
              <Text style={styles.playText}>
                {status.playing ? 'Ⅱ' : '▶'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={nextTrack}>
              <Text style={styles.skip}>▶|</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.playingStatus}>
            {status.isBuffering ? 'LOADING...' : status.playing ? 'PLAYING' : 'PAUSED'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <Header />

      <ScrollView showsVerticalScrollIndicator={false}>
        {tab === 'Home' && (
          <View style={styles.page}>
            <Text style={styles.greeting}>WELCOME TO SONORA</Text>
            <Text style={styles.heading}>Feel the music.</Text>

            <TouchableOpacity
              style={styles.feature}
              onPress={() => {
                if (hasTrack) setFullPlayer(true);
                else chooseMusic();
              }}
            >
              <Text style={styles.featureLabel}>YOUR MUSIC SPACE</Text>
              <Text style={styles.featureTitle}>Every song,</Text>
              <Text style={styles.featureTitle}>every moment.</Text>
              <Text style={styles.featureButton}>▶  LISTEN NOW</Text>
            </TouchableOpacity>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Music</Text>
              <Text style={styles.seeAll}>{tracks.length} tracks</Text>
            </View>

            {tracks.length === 0 ? (
              <TouchableOpacity style={styles.empty} onPress={chooseMusic}>
                <Text style={styles.emptyIcon}>＋</Text>
                <Text style={styles.songTitle}>Add your first song</Text>
                <Text style={styles.songArtist}>Choose music from your phone</Text>
              </TouchableOpacity>
            ) : (
              tracks.slice(0, 4).map((item, index) => (
                <SongRow key={item.id} item={item} index={index} />
              ))
            )}
          </View>
        )}

        {tab === 'Discover' && (
          <View style={styles.page}>
            <Text style={styles.heading}>Discover</Text>
            <Text style={styles.subheading}>
              Your music collection starts here.
            </Text>

            <TouchableOpacity style={styles.addButton} onPress={chooseMusic}>
              <Text style={styles.addButtonText}>＋  IMPORT MUSIC</Text>
            </TouchableOpacity>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Tracks</Text>
            </View>

            {tracks.map((item, index) => (
              <SongRow key={item.id} item={item} index={index} />
            ))}
          </View>
        )}

        {tab === 'Library' && (
          <View style={styles.page}>
            <Text style={styles.heading}>Your Library</Text>
            <Text style={styles.subheading}>
              All your local music in one place.
            </Text>

            <TouchableOpacity style={styles.addButton} onPress={chooseMusic}>
              <Text style={styles.addButtonText}>＋  ADD LOCAL MUSIC</Text>
            </TouchableOpacity>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>All Songs</Text>
              <Text style={styles.seeAll}>{tracks.length} songs</Text>
            </View>

            {tracks.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>♫</Text>
                <Text style={styles.songTitle}>Your library is empty</Text>
                <Text style={styles.songArtist}>
                  Import MP3 or other supported audio files.
                </Text>
              </View>
            ) : (
              tracks.map((item, index) => (
                <SongRow key={item.id} item={item} index={index} />
              ))
            )}
          </View>
        )}

        {tab === 'Audio' && (
          <View style={styles.page}>
            <Text style={styles.heading}>Audio Studio</Text>
            <Text style={styles.subheading}>
              Your listening information.
            </Text>

            <View style={styles.audioCard}>
              <Text style={styles.audioTitle}>AUDIO PLAYER</Text>
              <Text style={styles.audioDescription}>
                {hasTrack && track ? track.name : 'No song selected'}
              </Text>
              <Text style={styles.audioDescription}>
                {status.playing ? 'Currently playing' : 'Playback stopped'}
              </Text>
            </View>

            <View style={styles.audioCard}>
              <Text style={styles.audioTitle}>EQUALIZER</Text>
              <Text style={styles.audioDescription}>
                Equalizer controls are not implemented in this version.
              </Text>
            </View>

            <View style={styles.audioCard}>
              <Text style={styles.audioTitle}>BASS BOOST</Text>
              <Text style={styles.audioDescription}>
                Bass enhancement is not implemented in this version.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {hasTrack && track && (
        <TouchableOpacity
          style={styles.miniPlayer}
          onPress={() => setFullPlayer(true)}
        >
          <View style={styles.miniArt}>
            <Text style={{ color: C.purple, fontSize: 22 }}>♫</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.miniTitle} numberOfLines={1}>
              {track.name}
            </Text>
            <Text style={styles.miniArtist}>Local Music</Text>
          </View>

          <TouchableOpacity onPress={togglePlay}>
            <Text style={styles.miniPlay}>
              {status.playing ? 'Ⅱ' : '▶'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={nextTrack}>
            <Text style={styles.miniNext}>▶|</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      <View style={styles.tabBar}>
        {[
          ['Home', '⌂'],
          ['Discover', '⌕'],
          ['Library', '▤'],
          ['Audio', '♫'],
        ].map(([name, icon]) => (
          <TouchableOpacity
            key={name}
            style={styles.tabItem}
            onPress={() => setTab(name)}
          >
            <Text style={[styles.tabIcon, tab === name && styles.active]}>
              {icon}
            </Text>
            <Text style={[styles.tabLabel, tab === name && styles.active]}>
              {name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  splash: {
    flex: 1, backgroundColor: C.bg,
    justifyContent: 'center', alignItems: 'center',
  },
  splashCenter: { alignItems: 'center' },
  splashIcon: {
    width: 76, height: 76, borderRadius: 24,
    backgroundColor: C.purple, justifyContent: 'center',
    alignItems: 'center', marginBottom: 22,
  },
  splashLogo: {
    color: 'white', fontSize: 38, fontWeight: '900', letterSpacing: 8,
  },
  splashTag: { color: C.purple, fontSize: 10, letterSpacing: 3, marginTop: 12 },
  credit: { position: 'absolute', bottom: 40, alignItems: 'center' },
  creditText: { color: '#AAAAAF', fontSize: 12, letterSpacing: 1 },
  creditSmall: { color: '#555560', fontSize: 9, marginTop: 8 },
  header: {
    paddingHorizontal: 22, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { color: 'white', fontSize: 23, fontWeight: '900', letterSpacing: 4 },
  tagline: { color: C.muted, fontSize: 8, letterSpacing: 2, marginTop: 4 },
  avatar: {
    width: 38, height: 38, borderRadius: 20,
    backgroundColor: C.purple, justifyContent: 'center', alignItems: 'center',
  },
  page: { paddingHorizontal: 22, paddingBottom: 25 },
  greeting: { color: C.purple, fontSize: 10, letterSpacing: 3, marginTop: 15 },
  heading: { color: 'white', fontSize: 30, fontWeight: '800', marginTop: 8 },
  subheading: { color: C.muted, fontSize: 13, marginTop: 7, marginBottom: 20 },
  feature: {
    backgroundColor: '#242034', padding: 23,
    borderRadius: 22, marginTop: 22, marginBottom: 12,
  },
  featureLabel: { color: C.purple, fontSize: 10, letterSpacing: 3 },
  featureTitle: { color: 'white', fontSize: 28, fontWeight: '800', marginTop: 7 },
  featureButton: {
    color: 'white', backgroundColor: C.purple,
    alignSelf: 'flex-start', overflow: 'hidden',
    paddingVertical: 11, paddingHorizontal: 17,
    borderRadius: 22, marginTop: 20, fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 25, marginBottom: 15,
  },
  sectionTitle: { color: 'white', fontSize: 18, fontWeight: '700' },
  seeAll: { color: C.purple, fontSize: 12 },
  songRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 13 },
  songArt: {
    width: 52, height: 52, borderRadius: 12,
    backgroundColor: C.card, justifyContent: 'center', alignItems: 'center',
  },
  songTitle: { color: 'white', fontSize: 14, fontWeight: '600' },
  songArtist: { color: C.muted, fontSize: 11, marginTop: 5 },
  more: { color: '#AAAAAF', fontSize: 18, paddingHorizontal: 5 },
  addButton: {
    backgroundColor: C.purple, padding: 16,
    borderRadius: 14, alignItems: 'center', marginTop: 15,
  },
  addButtonText: { color: '#171320', fontWeight: '800', letterSpacing: 1 },
  empty: {
    backgroundColor: C.card, borderRadius: 18,
    padding: 28, alignItems: 'center', marginTop: 15,
  },
  emptyIcon: { color: C.purple, fontSize: 35, marginBottom: 12 },
  audioCard: { backgroundColor: C.card, padding: 20, borderRadius: 18, marginTop: 16 },
  audioTitle: { color: 'white', fontWeight: '800', letterSpacing: 2 },
  audioDescription: { color: C.muted, fontSize: 12, marginTop: 10 },
  miniPlayer: {
    marginHorizontal: 12, marginBottom: 8,
    backgroundColor: '#20202A', borderRadius: 14,
    padding: 9, flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  miniArt: {
    width: 42, height: 42, borderRadius: 9,
    backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center',
  },
  miniTitle: { color: 'white', fontSize: 12, fontWeight: '700' },
  miniArtist: { color: C.muted, fontSize: 10, marginTop: 4 },
  miniPlay: { color: 'white', fontSize: 19, paddingHorizontal: 8 },
  miniNext: { color: 'white', fontSize: 17, paddingHorizontal: 7 },
  tabBar: {
    height: 65, borderTopWidth: 1, borderTopColor: '#24242D',
    flexDirection: 'row', justifyContent: 'space-around',
    alignItems: 'center', backgroundColor: C.bg,
  },
  tabItem: { alignItems: 'center', flex: 1 },
  tabIcon: { color: C.muted, fontSize: 22 },
  tabLabel: { color: C.muted, fontSize: 10, marginTop: 3 },
  active: { color: C.purple },
  playerHeader: {
    paddingHorizontal: 24, paddingVertical: 15,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  back: { color: 'white', fontSize: 32 },
  nowLabel: { color: 'white', fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  nowSub: { color: C.muted, fontSize: 9, marginTop: 4 },
  playerContent: { flex: 1, paddingHorizontal: 27, justifyContent: 'center' },
  bigArt: {
    width: '100%', aspectRatio: 1, borderRadius: 24,
    backgroundColor: '#242034', justifyContent: 'center', alignItems: 'center',
    marginBottom: 30,
  },
  bigMusicIcon: { color: C.purple, fontSize: 110 },
  bigArtLabel: { color: '#AAA0C5', fontSize: 10, letterSpacing: 5 },
  trackInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
  bigTitle: { color: 'white', fontSize: 21, fontWeight: '800' },
  bigArtist: { color: C.muted, fontSize: 13, marginTop: 7 },
  heart: { color: C.purple, fontSize: 30, paddingLeft: 12 },
  progressArea: { marginBottom: 30 },
  progressBar: {
    height: 5, borderRadius: 5, backgroundColor: '#353540',
    justifyContent: 'center',
  },
  progressFill: {
    height: 5, backgroundColor: C.purple, borderRadius: 5,
  },
  progressDot: {
    width: 12, height: 12, borderRadius: 7,
    backgroundColor: 'white', position: 'absolute', marginLeft: -6,
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  timeText: { color: C.muted, fontSize: 10 },
  controls: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-evenly', marginBottom: 22,
  },
  skip: { color: 'white', fontSize: 25 },
  playButton: {
    width: 68, height: 68, borderRadius: 40,
    backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center',
  },
  playText: { color: 'white', fontSize: 25, fontWeight: 'bold' },
  playingStatus: {
    color: C.purple, textAlign: 'center',
    fontSize: 10, letterSpacing: 3, marginBottom: 20,
  },
});
