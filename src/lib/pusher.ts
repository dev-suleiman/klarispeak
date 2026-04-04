import Pusher from "pusher";
import PusherJS from "pusher-js";

// Server-side Pusher
export const pusherServer = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.PUSHER_CLUSTER!,
  useTLS: true,
});

// Client-side Pusher (singleton)
let pusherClient: PusherJS | null = null;

export function getPusherClient() {
  if (!pusherClient) {
    pusherClient = new PusherJS(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });
  }
  return pusherClient;
}

export const PUSHER_EVENTS = {
  SESSION_STARTED: "session-started",
  SESSION_ENDED: "session-ended",
  PARTICIPANT_JOINED: "participant-joined",
  PARTICIPANT_LEFT: "participant-left",
  AUDIENCE_COUNT_UPDATED: "audience-count-updated",
} as const;

export function getSessionChannel(sessionId: string) {
  return `session-${sessionId}`;
}
