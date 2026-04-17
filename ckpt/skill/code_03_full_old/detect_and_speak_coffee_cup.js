/** 
    * Detects the presence of a coffee cup and announces it by speaking.
    */
   
async function detect_and_speak_coffee_cup() {
    const object_name = "coffee cup";
    while (true) {
        const detectionResult = await detect_and_measure_object(object_name);
        if (detectionResult.detected) {
            await speak(`I see a ${object_name}`);
            break;
        }
        await sleep(1000); // Wait for 1 second before checking again
    }
}