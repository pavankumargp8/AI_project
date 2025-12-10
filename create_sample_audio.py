"""
Script to create a sample meeting audio using Windows Text-to-Speech
"""
import pyttsx3
import os

# Initialize TTS engine
engine = pyttsx3.init()

# Sample meeting transcript
meeting_text = """
Hello everyone, welcome to today's project standup meeting. 
Let's go through our updates.

John, can you start?

Sure. Yesterday I completed the user authentication module. 
I fixed three bugs related to password validation. 
Today I'll be working on the dashboard integration. 
I need Sarah to review the API documentation before I proceed.

Great, thanks John. Sarah, your turn.

Hi team. I finished the database migration scripts yesterday. 
All tests are passing in the staging environment. 
Today I'll review John's API docs and work on the reporting module. 
No blockers at the moment.

Excellent work everyone. Let me summarize our action items.
John will integrate the dashboard and needs Sarah's review by end of day.
Sarah will complete the API review and continue with reporting.
Our next meeting is scheduled for Friday at 10 AM.
Any questions? No? Great, let's get back to work. Meeting adjourned.
"""

# Set properties
engine.setProperty('rate', 150)  # Speed of speech
engine.setProperty('volume', 0.9)  # Volume level

# Save to file
output_path = os.path.join(os.path.dirname(__file__), "sample_meeting.mp3")
engine.save_to_file(meeting_text, output_path)
engine.runAndWait()

print(f"Sample audio created: {output_path}")
