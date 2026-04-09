async function speakToHuman(message) {
    // Uses TTS to speak a message
    await bot.tts(message);
}