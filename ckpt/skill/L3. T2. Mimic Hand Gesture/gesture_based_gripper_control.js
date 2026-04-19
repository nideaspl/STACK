/** 
    * Control the gripper based on hand gestures ('pre-grasp' opens, 'grasped' closes) for a specified duration.
    */
   
async function gesture_based_gripper_control(duration) {
    const startTime = Date.now();
    while (Date.now() - startTime < duration * 1000) {
        const gestureType = await bot.handGestureType();
        if (gestureType === 'pre-grasp') {
            await bot.openGripper();
            console.log('Gripper opened for pre-grasp gesture');
        } else if (gestureType === 'grasped') {
            await bot.closeGripper();
            console.log('Gripper closed for grasped gesture');
        }
        await sleep(500); // Check every 500ms
    }
}