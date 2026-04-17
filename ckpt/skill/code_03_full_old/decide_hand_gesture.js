/** 
    * Decides whether the human hand gesture is 'grasped' or 'pre-grasp' based on the robot's perception without resetting position.
    */
   
async function decide_hand_gesture() {
    const gesture = await bot.handGestureType();

    if (gesture === "grasped") {
        return { gesture: "grasped", success: true };
    } else if (gesture === "pre-grasp") {
        return { gesture: "pre-grasp", success: true };
    } else {
        return { gesture: "none", success: false, reason: "No recognizable gesture detected." };
    }
}