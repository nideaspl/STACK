/** 
    * Safely attempts to receive an object from a human, retrying up to a maximum number of attempts if failures occur.
    */
   
async function receive_object_with_retry(object_name, threshold, max_attempts) {
    let attempts = 0;
    while (attempts < max_attempts) {
        attempts++;
        console.log(`Attempt ${attempts} to receive ${object_name}`);

        try {
            // Attempt to receive the object
            const result = await receive_and_verify_stability(object_name, threshold);

            if (result.success) {
                console.log(`${object_name} received successfully.`);
                return { success: true, message: `${object_name} received successfully.` };
            } else {
                console.warn(`Failed to receive ${object_name}: ${result.reason}`);
            }
        } catch (error) {
            console.error(`Error during attempt ${attempts}:`, error);
        }

        // Reset position for safety before retrying
        await bot.resetPosition();
    }

    console.error(`Failed to receive ${object_name} after ${max_attempts} attempts.`);
    return { success: false, message: `Failed to receive ${object_name} after ${max_attempts} attempts.` };
}