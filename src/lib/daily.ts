const DAILY_API_URL = "https://api.daily.co/v1";

export async function createDailyRoom(sessionId: string, expiresInSeconds = 7200) {
  const response = await fetch(`${DAILY_API_URL}/rooms`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
    },
    body: JSON.stringify({
      name: `speakup-${sessionId}`,
      properties: {
        exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
        max_participants: 9,
        enable_prejoin_ui: false,
        enable_knocking: false,
        enable_screenshare: true,
        enable_recording: "local",
        start_video_off: false,
        start_audio_off: false,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create Daily room: ${error}`);
  }

  return response.json() as Promise<{ name: string; url: string; id: string }>;
}

export async function deleteDailyRoom(roomName: string) {
  const response = await fetch(`${DAILY_API_URL}/rooms/${roomName}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
    },
  });

  return response.ok;
}

export async function createMeetingToken(roomName: string, isOwner = false) {
  const response = await fetch(`${DAILY_API_URL}/meeting-tokens`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
    },
    body: JSON.stringify({
      properties: {
        room_name: roomName,
        is_owner: isOwner,
        enable_screenshare: isOwner,
      },
    }),
  });

  if (!response.ok) throw new Error("Failed to create meeting token");

  const data = await response.json();
  return data.token as string;
}
