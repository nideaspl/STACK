/** 
    * Logs joint positions for 5 iterations with LED indicators before disabling and enabling torque.
    */
   
async function logging_phase_with_led() {
    const loggedPositions = [];

    for (let i = 0; i < 5; i++) {
        try {
            // Turn on LED before disabling torque
            await bot.turnOnLED();
            await sleep(1000); // Wait for 1 second
            await bot.turnOffLED();
            await bot.disableTorque();

            // Turn on LED before enabling torque
            await bot.turnOnLED();
            await sleep(1000); // Wait for 1 second
            await bot.turnOffLED();
            await bot.enableTorque();

            // Log the current joint positions
            const jointPositionResult = await bot.getCurrentJointsPosition();
            if (jointPositionResult.success) {
                loggedPositions.push(jointPositionResult.data);
            } else {
                await bot.resetPosition();
                throw new Error("Failed to retrieve joint positions.");
            }
        } catch (error) {
            console.error(`Iteration ${i + 1} failed: ${error.message}`);
        }
    }

    return loggedPositions;
}