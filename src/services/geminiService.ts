export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

export const chatWithFriendStream = async function* (message: string, history: ChatMessage[], persona?: 'khokan' | 'minu' | 'orko' | 'dadu' | 'tunu') {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message, history, persona }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `HTTP error! status: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("Response body is not readable");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    // Keep the last incomplete line
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data:")) {
        const dataStr = line.slice(5).trim();
        if (dataStr === "[DONE]") {
          return;
        }
        try {
          const data = JSON.parse(dataStr);
          if (data.error) {
            throw new Error(data.error);
          }
          yield { text: data.text };
        } catch (e: any) {
          console.error("Chunk parsing error:", e);
          throw e; // Propagate the error so the UI catch block is hit
        }
      }
    }
  }
};

export const speakText = async (text: string, voice?: 'khokan' | 'minu' | 'orko' | 'dadu' | 'tunu'): Promise<string | null> => {
  try {
    const response = await fetch("/api/speak", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, voice }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      if (response.status === 403 || response.status === 401 || errData.error?.includes('PERMISSION_DENIED')) {
        const mockErr = new Error("PERMISSION_DENIED");
        (mockErr as any).status = response.status;
        throw mockErr;
      }
      throw new Error(errData.error || `HTTP error! status: ${response.status}`);
    }

    const { pcm } = await response.json();
    return pcm || null;
  } catch (error: any) {
    console.error("Client side speakText error:", error);
    throw error;
  }
};
