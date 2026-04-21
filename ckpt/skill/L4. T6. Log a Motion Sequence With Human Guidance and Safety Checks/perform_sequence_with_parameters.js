/** 
    * Perform a sequence to adjust joint positions, log them, and follow the logged positions. Parameters include number of positions and adjustment duration.
    */
   
async function perform_sequence_with_parameters(iterations, adjustmentDuration) {
    const loggedPositions = await adjust_and_log_joint_positions(iterations, adjustmentDuration);
    await follow_logged_positions_with_validation(loggedPositions);
}