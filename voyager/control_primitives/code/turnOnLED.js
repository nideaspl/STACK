async function turnOnLED(color) {
    // Sets the status LED color (e.g., 'red', 'green', 'blue')
    await bot.setLED(color);
}