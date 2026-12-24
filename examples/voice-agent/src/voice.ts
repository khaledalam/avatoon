export interface Voice {
  /** The audio the avatar should lip-sync to. */
  stream: MediaStream;
  /** Your microphone, for the level meter. */
  microphone: MediaStream;
  stop: () => void;
}

const getMicrophone = () =>
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });

const stopTracks = (stream: MediaStream) =>
  stream.getTracks().forEach(track => track.stop());

/** The avatar mirrors your own voice. No API key needed. */
export async function mirrorMicrophone(): Promise<Voice> {
  const stream = await getMicrophone();
  return { stream, microphone: stream, stop: () => stopTracks(stream) };
}

/** A live conversation with the OpenAI Realtime API over WebRTC. */
export async function talkToAi(onEnd: () => void): Promise<Voice> {
  const microphone = await getMicrophone();
  const peer = new RTCPeerConnection();
  const speaker = new Audio();
  const stop = () => {
    peer.close();
    stopTracks(microphone);
    speaker.srcObject = null;
  };

  try {
    peer.addTrack(microphone.getAudioTracks()[0], microphone);
    const remote = new Promise<MediaStream>(resolve => {
      peer.ontrack = event => resolve(event.streams[0]);
    });
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'failed') onEnd();
    };

    // Ask the AI to speak first, so the avatar greets you.
    const events = peer.createDataChannel('oai-events');
    events.onopen = () =>
      events.send(
        JSON.stringify({
          type: 'response.create',
          response: { instructions: 'Greet the user and ask how they are.' },
        })
      );
    events.onclose = onEnd;

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    const response = await fetch('/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/sdp' },
      body: offer.sdp,
    });
    const answer = await response.text();
    if (!response.ok) throw new Error(answer);
    await peer.setRemoteDescription({ type: 'answer', sdp: answer });

    const stream = await remote;
    // Avatoon only listens to a stream, so play it here.
    speaker.srcObject = stream;
    await speaker.play();
    return { stream, microphone, stop };
  } catch (error) {
    stop();
    throw error;
  }
}
