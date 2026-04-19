/** 
    * Scans and stops at the bottle, first at the base and then at the shoulder, using the closest distance detection method.
    */
   
async function scan_and_stop_at_bottle_base_and_shoulder() {
    // Scan and stop at the base of the bottle
    await scan_and_stop_at_closest_distance_with_steps('jointNameForBase', startRadiansForBase, endRadiansForBase, stepsForBase, 'bottle_base');
    
    // Scan and stop at the shoulder of the bottle
    await scan_and_stop_at_closest_distance_with_steps('jointNameForShoulder', startRadiansForShoulder, endRadiansForShoulder, stepsForShoulder, 'bottle_shoulder');
}