/**
 * Control LED state.
 */
async function set_led(state) {
    if (state === "on") await bot.turnOnLED();
    if (state === "off") await bot.turnOffLED();
}
