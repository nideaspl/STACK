/** 
    * Follow logged positions with validation of joint angles.
    */
   
async function follow_logged_positions_with_validation(loggedPositions) {
    for (const position of loggedPositions) {
        const isValid = await validate_joint_angles(position);
        if (!isValid) {
            await bot.speakToHuman(`Invalid joint angles detected for position: ${JSON.stringify(position)}`);
            continue;
        }

        const result = await bot.rotateJointsAltogether(
            position.b, position.s, position.e, position.t, position.r, position.g, 0.25
        );

        if (!result.success) {
            await bot.speakToHuman(`Failed to move to position: ${JSON.stringify(position)}`);
        }
    }
}