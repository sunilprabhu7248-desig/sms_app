// admin_dashboard.js 
async function updateStats() {
    try {
        var students = await apiCall('/api/admin/students', 'GET');
        var classes = await apiCall('/api/admin/classes', 'GET');
        var teachers = await apiCall('/api/admin/teachers', 'GET');
        var feedback = await apiCall('/api/admin/feedback', 'GET');

        var studentCount = Array.isArray(students) ? students.length : 0;
        var classCount = Array.isArray(classes) ? classes.length : 0;
        var teacherCount = Array.isArray(teachers) ? teachers.length : 0;
        var feedbackCount = Array.isArray(feedback) ? feedback.length : 0;

        // Update the h3 elements in the cards (assuming order: students, classes, teachers, feedback)
        var h3Elements = document.querySelectorAll('.card h3');
        if (h3Elements.length >= 4) {
            h3Elements[0].textContent = studentCount;
            h3Elements[1].textContent = classCount;
            h3Elements[2].textContent = teacherCount;
            h3Elements[3].textContent = feedbackCount;
        }
    } catch (e) {
        console.error('Failed to update stats:', e);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    updateStats();
});
