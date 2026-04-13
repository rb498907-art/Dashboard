# Dashboard

## Overview

This is a simple Student Dashboard web app built with HTML, CSS, and JavaScript.

The dashboard allows you to:
- add, edit, and remove student records
- track student grades and pass/fail status
- search and filter students by name, roll, or grade status
- sort student records by roll, name, or grade
- export student data as CSV
- store data locally in the browser using `localStorage`

## Files

- `dashbord.html` - main dashboard page and UI
- `dashbord.js` - dashboard logic for student management, filtering, sorting, and data persistence

## How to Use

1. Open `dashbord.html` in a browser.
2. Enter a student name, roll number, and grade.
3. Click **Add Student** to add the record to the dashboard.
4. Use the search, filter, and sort controls to view records.
5. Click **Export CSV** to download student data.

## Notes

- Grades are validated between 0 and 100.
- The dashboard saves data in the browser's local storage, so records persist after refresh.
- If you edit a student, click **Save changes** or **Cancel edit** to return to add mode.
