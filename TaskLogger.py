import csv
import time
from datetime import datetime
import os
class TaskLogger:
    def __init__(self, filename="task_log.csv"):
        self.filename = filename
        if not os.path.exists(filename):
            with open(filename, "w", newline="") as f:
                writer = csv.writer(f)
                writer.writerow([
                    "timestamp",
                    "task_name",
                    "skill_pool_size",
                    "total_turns",
                    "task_success",
                    "total_time",
                    "total_skill_calls",
                    "unique_skills_used",
                    "skill_reuse_rate",
                    "human_intervention_total",
                    "safety_intervention",
                    "grasp_adjustment",
                    "manual_reset",
                    "subjective_score",
                    "turn_1_prompt", "turn_1_time",
                    "turn_2_prompt", "turn_2_time",
                    "turn_3_prompt", "turn_3_time",
                    "turn_4_prompt", "turn_4_time",
                    "turn_5_prompt", "turn_5_time"
                ])

    def log(self, row):
        with open(self.filename, "a", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(row)