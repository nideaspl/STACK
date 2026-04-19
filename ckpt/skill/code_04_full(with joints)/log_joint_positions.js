/** 
    * Logs the current position of all the robot's joints and returns the joint angles in radians.
    */
   
async function log_joint_positions() {
    try {
        const jointPositions = await bot.currentJointPosition();
        console.log('Current Joint Positions:', jointPositions);
        return jointPositions;
    } catch (error) {
        console.error('Error logging joint positions:', error);
        return { success: false, reason: error.message };
    }
}