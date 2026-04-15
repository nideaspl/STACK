/** 
    * Performs a full interactive handover task. The robot approaches the specified object, opens the gripper, waits for the human to grasp the object, and then releases it upon detecting the 'grasped' gesture.
    */
   
async function interactive_handover(object_name) {
    try {
        // Step 1: Approach the object and open the gripper
        const approachResult = await approach_and_open_gripper_with_speech(object_name, 0.2);
        if (!approachResult.success) {
            console.error("Failed to approach and open gripper:", approachResult.reason);
            return { success: false, reason: approachResult.reason };
        }

        // Step 2: Wait for human gesture
        console.log("Waiting for human gesture...");
        let gestureResult;
        while (true) {
            gestureResult = await decide_hand_gesture();
            if (gestureResult.success && gestureResult.gesture === "grasped") {
                console.log("Human has grasped the object.");
                await bot.speakToHuman("You have grasped the object. Releasing now.");
                break;
            } else if (gestureResult.success && gestureResult.gesture === "pre-grasp") {
                console.log("Human is preparing to grasp the object.");
                await bot.speakToHuman("Please grasp the object firmly.");
            } else {
                console.log("No recognizable gesture detected. Retrying...");
                await sleep(1000); // Wait before retrying
            }
        }

        // Step 3: Release the object
        await bot.closeGripper();
        console.log("Object released.");
        await bot.speakToHuman("Object handover complete.");

        return { success: true };
    } catch (error) {
        console.error("Error during interactive handover:", error);
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}