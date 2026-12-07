// 1. Page elements
const form = document.querySelector('#class-form');
const fields = form.elements;
const classList = document.querySelector('#class-list');
const emptyMessage = document.querySelector('#empty-classes');
const statusMessage = document.querySelector('#form-status');
const calendar = document.querySelector('#calendar');
const weekLabel = document.querySelector('#week');
const dayInputs = [...form.querySelectorAll('input[name="days"]')];
const previousWeekButton = document.querySelector('#previous-week');
const nextWeekButton = document.querySelector('#next-week');
const todayButton = document.querySelector('#today-week');

// 2. Planner data
// Classes exist only while this page is open. Reloading starts an empty planner.
const classes = [];
const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dayValues = dayNames.map((day) => day.toLowerCase());
let displayedMonday = getMonday(new Date());

// 3. Read and validate the form
function readClassForm() {
  const data = new FormData(form);
  return {
    className: data.get('className').trim(),
    days: data.getAll('days'),
    startTime: data.get('startTime'),
    endTime: data.get('endTime'),
    semesterStart: data.get('semesterStart'),
    semesterEnd: data.get('semesterEnd'),
    location: data.get('location').trim(),
  };
}

function clearValidationErrors() {
  for (const input of form.querySelectorAll('input')) {
    input.setCustomValidity('');
  }
}

function validateClassForm() {
  clearValidationErrors();
  // each of these if statements is a different possible error 

  if (!fields.className.value.trim()) { // gets field name, .trim removes whitespace
    fields.className.setCustomValidity('Enter a class name.');
  }

  const hasMeetingDay = dayInputs.some((input) => input.checked);
  if (!hasMeetingDay) {
    dayInputs[0].setCustomValidity('Select at least one meeting day.');
  }

  const hasBothTimes = fields.startTime.value && fields.endTime.value;
  if (hasBothTimes && fields.endTime.value <= fields.startTime.value) {
    fields.endTime.setCustomValidity('End time must be later than start time.');
  }

  const hasBothDates = fields.semesterStart.value && fields.semesterEnd.value;
  if (hasBothDates && fields.semesterEnd.value < fields.semesterStart.value) {
    fields.semesterEnd.setCustomValidity('Semester end must be on or after semester start.');
  }

  return form.reportValidity();
}

// 4. Dates and meeting times
function getMonday(date) {
  const monday = new Date(date);
  monday.setHours(12, 0, 0, 0);
  const weekday = monday.getDay(); // JavaScript counts Sunday as 0.
  let daysSinceMonday = weekday - 1;
  if (weekday === 0) daysSinceMonday = 6;
  monday.setDate(monday.getDate() - daysSinceMonday);
  return monday;
}

function addDays(date, numberOfDays) {
  const result = new Date(date);
  result.setDate(result.getDate() + numberOfDays);
  return result;
}

function getDayValue(date) {
  let dayIndex = date.getDay() - 1;
  if (date.getDay() === 0) dayIndex = 6;
  return dayValues[dayIndex];
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date;
}

function getClassesForDate(date) {
  const dateString = dateKey(date);
  const meetingDay = getDayValue(date);
  const meetings = classes.filter((classInfo) => {
    const meetsOnThisDay = classInfo.days.includes(meetingDay);
    const withinSemester = dateString >= classInfo.semesterStart
      && dateString <= classInfo.semesterEnd;
    return meetsOnThisDay && withinSemester;
  });
  return meetings.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function findFirstMeeting(classInfo) {
  let date = parseLocalDate(classInfo.semesterStart);
  for (let i = 0; i < 7; i++) {
    if (dateKey(date) > classInfo.semesterEnd) return null;
    if (classInfo.days.includes(getDayValue(date))) return date;
    date = addDays(date, 1);
  }
  return null;
}

function formatTime(value) {
  const [hours, minutes] = value.split(':').map(Number);
  let period = 'AM';
  if (hours >= 12) period = 'PM';
  let displayHour = hours % 12;
  if (displayHour === 0) displayHour = 12;
  return `${displayHour}:${String(minutes).padStart(2, '0')} ${period}`;
}

// 5. Display the class list and weekly calendar
function createTextElement(tag, text) {
  const element = document.createElement(tag);
  // User-entered names and locations must remain text, not executable HTML.
  element.textContent = text;
  return element;
}

function renderClassList() {
  classList.replaceChildren();
  emptyMessage.hidden = classes.length > 0;
  for (const classInfo of classes) {
    const item = document.createElement('li');
    const meetingDays = classInfo.days.map((day) => day[0].toUpperCase() + day.slice(1));
    item.append(
      createTextElement('h3', classInfo.className),
      createTextElement('p', `${meetingDays.join(', ')} · ${classInfo.startTime}–${classInfo.endTime} (24-hour time)`),
      createTextElement('p', `Semester: ${classInfo.semesterStart} to ${classInfo.semesterEnd}`),
      createTextElement('p', `Location: ${classInfo.location || 'Not specified'}`),
    );
    classList.append(item);
  }
}

function createClassCard(classInfo) {
  const card = document.createElement('li');
  card.append(
    createTextElement('strong', classInfo.className),
    createTextElement('p', `${formatTime(classInfo.startTime)} – ${formatTime(classInfo.endTime)}`),
  );
  if (classInfo.location) {
    card.append(createTextElement('p', classInfo.location));
  }
  return card;
}

function createDayColumn(date, dayName) {
  const column = document.createElement('div');
  column.className = 'calendar-day';
  const isToday = dateKey(date) === dateKey(new Date());
  const dateLabel = createTextElement('time', date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  }));
  dateLabel.dateTime = dateKey(date);
  if (isToday) {
    column.classList.add('is-today');
    dateLabel.textContent += ' · Today';
  }
  column.append(createTextElement('h3', dayName), dateLabel);

  const meetings = getClassesForDate(date);
  if (meetings.length === 0) {
    const empty = createTextElement('p', 'No classes');
    empty.className = 'calendar-empty';
    column.append(empty);
    return column;
  }

  const list = document.createElement('ul');
  list.className = 'calendar-classes';
  for (const classInfo of meetings) {
    list.append(createClassCard(classInfo));
  }
  column.append(list);
  return column;
}

function renderWeek() {
  calendar.replaceChildren();
  const sunday = addDays(displayedMonday, 6);
  const options = { month: 'short', day: 'numeric', year: 'numeric' };
  weekLabel.textContent = `${displayedMonday.toLocaleDateString('en-US', options)} – ${sunday.toLocaleDateString('en-US', options)}`;
  for (let i = 0; i < 7; i++) {
    const date = addDays(displayedMonday, i);
    calendar.append(createDayColumn(date, dayNames[i]));
  }
}

function renderPlanner() {
  renderClassList();
  renderWeek();
}

// 6. User actions
function showAddMessage(classInfo, firstMeeting) {
  let classWord = 'classes';
  if (classes.length === 1) classWord = 'class';
  let message = `${classInfo.className} added. ${classes.length} ${classWord} in your planner.`;
  if (firstMeeting) {
    message += ' Calendar opened to its first meeting week.';
  } else {
    message += ' No selected meeting day falls within these semester dates.';
  }
  statusMessage.textContent = message;
}

function handleClassSubmit(event) {
  event.preventDefault(); // stops the browsers built in click handling
  statusMessage.textContent = '';
  if (!validateClassForm()) return; //if the form is invalid, return and therefore don't submit anything

  const classInfo = readClassForm();
  classes.push(classInfo);
  const firstMeeting = findFirstMeeting(classInfo);
  if (firstMeeting) displayedMonday = getMonday(firstMeeting);

  renderPlanner();
  form.reset();
  showAddMessage(classInfo, firstMeeting);
  fields.className.focus();
}

function changeWeek(numberOfWeeks) {
  displayedMonday = addDays(displayedMonday, numberOfWeeks * 7);
  renderPlanner();
}

function showCurrentWeek() {
  displayedMonday = getMonday(new Date());
  renderPlanner();
}

function handleFormInput() {
  clearValidationErrors();
  statusMessage.textContent = '';
}

// 7. Start the planner
// Run required-field validation in our submit handler alongside custom checks.
form.noValidate = true;
form.querySelector('button[type="submit"]').disabled = false;
form.addEventListener('input', handleFormInput);
form.addEventListener('submit', handleClassSubmit); // these event listeners say when "submit" is clicked, call the handleClassSubmit function
previousWeekButton.addEventListener('click', () => changeWeek(-1));
nextWeekButton.addEventListener('click', () => changeWeek(1));
todayButton.addEventListener('click', showCurrentWeek);

renderPlanner();
