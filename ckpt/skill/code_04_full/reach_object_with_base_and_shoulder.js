/** 
    * Scans and stops at an object using the base and shoulder joints sequentially. The object name and number of steps are configurable parameters.
    */
   
async function reach_object_with_base_and_shoulder(objectName, steps) {
    // Scan and stop at the base of the object
    await scan_and_stop_at_closest_distance_with_steps('base', -0.5, 0.5, steps, objectName);
    
    // Scan and stop at the shoulder of the object
    await scan_and_stop_at_closest_distance_with_steps('shoulder', -0.5, 0.5, steps, objectName);
}