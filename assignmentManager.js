class Assignment {
  constructor(assignmentName) {
    this.assignmentName = assignmentName;
    this.status = "released"; //default value
    this._grade = null;
  }

  //setter
  setGrade(grade) {
    this._grade = grade;

    //tests pass or fail and assigns to status
    if (grade > 50) {
      this.status = "pass";
    } else {
      this.status = "fail";
    }
  }

  getGrade() {
    return this._grade;
  }
}

class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = []; //array of Assignment objects
    this.overallGrade = null; //average of graded assignments
  
    //observer for notifications
    this._observer = observer || { notify() {} };

    //to track timers for startWorking so reminders can submit early
    this._workTimers = new Map();  //key assignmentName - timer id
  }

  //setters
  setFullName(name) {
    this.fullName = name;
  }

  setEmail(email) {
    this.email = email;
  }

  //looks through array and returns the first assignment where th
  _findAssignment(assignmentName) {
    return this.assignmentStatuses.find((a) => a.assignmentName === assignmentName);
  }

  //gets all assignments with real number grade and computes average
  _recalculateOverallGrade() {
    const graded = this.assignmentStatuses.filter(
      (a) => typeof a.getGrade() === "number"
    );
    if (graded.length === 0) {
      this.overallGrade = null;
      return;
    }
    const total = graded.reduce((sum, a) => sum + a.getGrade(), 0);
    this.overallGrade = total / graded.length;
  }

  //updates an assignment by releasing it or grading it and notifies observer
  updateAssignmentStatus(assignmentName, grade) {
    let assignment = this._findAssignment(assignmentName);

    if (!assignment) {
      assignment = new Assignment(assignmentName);
      //constructor sets status = "released"
      this.assignmentStatuses.push(assignment);
      this._observer.notify(this, assignmentName, "released");
    }

    if (typeof grade === "number") {
      assignment.setGrade(grade); //sets pass/fail
      this._recalculateOverallGrade();
      this._observer.notify(this, assignmentName, assignment.status);
    }
  }

  //returns assignment status and handles if it hasnt been assigned
  getAssignmentStatus(assignmentName) {
    const assignment = this._findAssignment(assignmentName);

    if (!assignment) {
      return "Hasn't been assigned";
    }

    if (assignment.status === "pass") {
      return "Pass";
    }
    if (assignment.status === "fail") {
      return "Fail";
    }

    return assignment.status;
  }

  //sets the assignment to working and schedules an automatic submission after 500ms
  startWorking(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
      this._observer.notify(this, assignmentName, "released");
    }

    assignment.status = "working";
    this._observer.notify(this, assignmentName, "working");

    //clear any existing timer for this assignment
    if (this._workTimers.has(assignmentName)) {
      clearTimeout(this._workTimers.get(assignmentName));
    }

    const timerId = setTimeout(() => {
      this.submitAssignment(assignmentName);
    }, 500);

    this._workTimers.set(assignmentName, timerId);
  }

  //sets the assignment to working and schedules an automatic submission after 500ms.
  submitAssignment(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
      this._observer.notify(this, assignmentName, "released");
    }

    //cancel pending auto-submit from startWorking, if any
    if (this._workTimers.has(assignmentName)) {
      clearTimeout(this._workTimers.get(assignmentName));
      this._workTimers.delete(assignmentName);
    }

    //if already graded pass/fail don't re-submit
    if (assignment.status === "pass" || assignment.status === "fail") {
      return;
    }

    assignment.status = "submitted";
    this._observer.notify(this, assignmentName, "submitted");

    //async grading after 500ms
    setTimeout(() => {
      const randomGrade = Math.floor(Math.random() * 101); //0–100
      assignment.setGrade(randomGrade); //sets pass/fail
      this._recalculateOverallGrade();
      this._observer.notify(this, assignmentName, assignment.status);
    }, 500);
  }

  //returns the student's average grade across all graded assignments
  getGrade() {
    this._recalculateOverallGrade();
    return this.overallGrade;
  }
}

class Observer {
  //logs formatted message when student's assignment status changes
    notify(student, assignmentName, status) {
    const name = student.fullName;

    let message;

    //choose the correct notification message based on new status
    switch (status) {
      case "released":
        message = `Observer → ${name}, ${assignmentName} has been released.`;
        break;
      case "working":
        message = `Observer → ${name} is working on ${assignmentName}.`;
        break;
      case "submitted":
        message = `Observer → ${name} has submitted ${assignmentName}.`;
        break;
      case "final reminder":
        message = `Observer → ${name}, final reminder for ${assignmentName}.`;
        break;
      case "pass":
        message = `Observer → ${name} has passed ${assignmentName}`;
        break;
      case "fail":
        message = `Observer → ${name} has failed ${assignmentName}`;
        break;
      default:
        message = `Observer → ${name}, ${assignmentName} is now ${status}.`;
    }
    console.log(message);
  }
}

class ClassList {
  constructor(observer) {
    this._observer = observer;
    this.students = [];  //array of Student objects
  }

  //adds student to class and prints confirmation
  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  //removes student from class list by object or name
  removeStudent(studentOrName) {
    const name =
      typeof studentOrName === "string"
        ? studentOrName
        : studentOrName.fullName;

    this.students = this.students.filter((s) => s.fullName !== name);
  }

  //finds and returns student with given full name
  findStudentByName(name) {
    return this.students.find((s) => s.fullName === name);
  }

  //returns students who havent submitted a specific assignment
  findOutstandingAssignments(assignmentName) {
    const isOutstanding = (status) =>
      status !== "submitted" && status !== "pass" && status !== "fail";

    const result = [];

    if (assignmentName) {
      this.students.forEach((student) => {
        //find assignment with given name for student
        const assignment = student.assignmentStatuses.find(
          (a) => a.assignmentName === assignmentName
        );
        //includes student if assignment exists and status is outstanding
        if (assignment && isOutstanding(assignment.status)) {
          result.push(student.fullName);
        }
      });
    } 
    //if no assignment name was provided, looks for any oustanding assignments for each student
    else {
      this.students.forEach((student) => {
        const hasOutstanding = student.assignmentStatuses.some((a) =>
          isOutstanding(a.status)
        );
        if (hasOutstanding) {
          result.push(student.fullName);
        }
      });
    }

    return result;
  }

  releaseAssignmentsParallel(assignmentNames) {
    //create a list of promises, one for each assignment to be released
    const promises = assignmentNames.map((assignmentName) => {
      return new Promise((resolve) => {
        //use setTimeout to make each release asynchronous
        setTimeout(() => {
          //release this assignment to every student in the class
            this.students.forEach((student) => {
            student.updateAssignmentStatus(assignmentName);
          });
          //resolve once this assignment has been to all students
          resolve();
        }, 0);
      });
    });
    //run all assignment releases in parallel and return a single promise
    return Promise.all(promises);
  }

  sendReminder(assignmentName) {
  this.students.forEach((student) => {
    //find the assignment for this student
    let assignment = student.assignmentStatuses.find(
      (a) => a.assignmentName === assignmentName
    );

    //if the assignment does not exist for this student, create/release it
    if (!assignment) {
      student.updateAssignmentStatus(assignmentName); //creates + "released" + notify
      assignment = student.assignmentStatuses.find(
        (a) => a.assignmentName === assignmentName
      );
    }

    if (!assignment) return; //safety

    //skip if already completed: submitted or graded
    if (
      assignment.status === "submitted" ||
      assignment.status === "pass" ||
      assignment.status === "fail"
    ) {
      return;
    }

    //update status to "final reminder"
    assignment.status = "final reminder";

    //notify via Observer (includes name, assignment, status)
    this._observer.notify(student, assignmentName, "final reminder");

    //force submission even if they were still working or not startec
    //this will also cancel any pending working timer
    student.submitAssignment(assignmentName);
  });
}
}