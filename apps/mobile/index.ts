import TrackPlayer from "react-native-track-player";
import { playbackService } from "./src/services/playbackService";
import "expo-router/entry";

TrackPlayer.registerPlaybackService(() => playbackService);
