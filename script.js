 let totalDropsNeeded = 10000000;
 let completedDrops = 0;
       
fetch('bikedata.json')
    .then(response => response.json())
    .then(data => {

        let totalDistanceNeeded = 0;
        let completedDistance = 0;
        completedDrops = data.activities.at(-1).drop_total; // Current drops in account as of most recent activity
        const bikeProgressBarsContainer = document.getElementById('bikeProgressBars');
        
        // Loop through all bikes
        data.bikes.forEach(bike => {
            let bikeDistanceNeeded = 0;
            let bikeCompletedDistance = 0;
            
            // Loop through all levels in each bike
            bike.levels.forEach(level => {
                // Sum distance_needed where purchased is false
       
                    bikeDistanceNeeded += level.distance_needed || 0;
                    bikeCompletedDistance += level.distance_completed || 0;
                    
                    totalDistanceNeeded += level.distance_needed || 0;
                    completedDistance += level.distance_completed || 0;

                 totalDropsNeeded += level.price || 0;
                
                 if (level.purchased) {
                   completedDrops += level.price || 0;
                 }
             
            });
            
            // Calculate progress for this bike
            const bikeProgressPercentage = bikeDistanceNeeded > 0 
                ? Math.round((bikeCompletedDistance / bikeDistanceNeeded) * 100) 
                : 0;
            
            // Create progress bar for this bike
            const bikeProgressHTML = `
                <div class="bike-progress-item">
                    <div class="bike-header">
                        <div class="bike-name">${bike.name}</div>
                        <div class="bike-stats">
                            <span>${bikeCompletedDistance}</span> / ${bikeDistanceNeeded} km
                        </div>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar bike-progress-bar" data-progress="${bikeProgressPercentage}">
                            <span class="progress-text">${bikeProgressPercentage}%</span>
                        </div>
                    </div>
                </div>
            `;
            
            bikeProgressBarsContainer.innerHTML += bikeProgressHTML;
        });
        
        const remainingDistance = totalDistanceNeeded - completedDistance;
        const progressPercentage = totalDistanceNeeded > 0 
            ? Math.round((completedDistance / totalDistanceNeeded) * 100) 
            : 0;
        
    

        // Update the overall display
        document.getElementById('totalDropsNeeded').textContent = formatNumber(totalDropsNeeded);
        document.getElementById('dropsSpent').textContent = formatNumber(completedDrops);
   
        document.getElementById('totalDistanceNeeded').textContent = totalDistanceNeeded.toLocaleString();
        document.getElementById('completedDistance').textContent = completedDistance.toLocaleString();
        document.getElementById('remainingDistance').textContent = remainingDistance.toLocaleString();
        document.getElementById('progressText').textContent = `${progressPercentage}%`;
        

        document.getElementById('progressBar').style.width = `${progressPercentage}%`;

        
        document.querySelectorAll('.bike-progress-bar').forEach(bar => {
            const progress = bar.getAttribute('data-progress');
            bar.style.width = `${progress}%`;
        });

        
        console.log('Total distance needed:', totalDistanceNeeded);
        console.log('Completed distance:', completedDistance);
        console.log('Progress:', progressPercentage + '%');
    })
    .catch(error => console.error('Error loading bike data:', error));

async function updateActivitesFromCSV() {

    fetch('sessions.csv').then(response => response.text()).then(csvText => {
        const activities = csvText.split('\n').slice(1).filter(line => (line.length > 0)).map(line => {
            
            console.log(line.length);
            const [date, start_time, start_drops, end_time, end_drops] = line.split(',');
            console.log(date);
            return {
                date: date.trim(),
                start_time: start_time.trim(),
                start_drops: parseInt(start_drops, 10),
                end_time: end_time.trim(),
                end_drops: parseInt(end_drops, 10)
            };
        });
        console.log(activities);
        populateActivities(activities);
    }).catch(error => console.error('Error loading sessions data:', error));

}

function formatHoursToHHMM(hours) {
    const totalMinutes = Math.round(hours * 60);
    const hh = Math.floor(totalMinutes / 60);
    const mm = totalMinutes % 60;

    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

updateActivitesFromCSV();

// Function to populate activities
// activities is expected to be an array of objects 
/* 
{
    "date" : "2026-12-12",
    "start_time": " 03:53 PM",
    "start_drops" : 250357,
    "end_time": " 04:53 PM",
    "end_drops": 251451
}

*/
function populateActivities(activities) {
    let totalDuration = 0;
    let totalDropsEarned = 0;
    const activitiesContent = document.getElementById('activitiesContent');
    
    if (!activities || activities.length === 0) {
        activitiesContent.innerHTML = '<p class="loading">No activities found.</p>';
        return;
    }
    
    // Sort activities by timestamp (oldest first)
    const sortedActivities = [...activities].sort((a, b) => 
        new Date(a.date) - new Date(b.date)
    );


    let activityListHTML = '';

    // Add individual activities
    sortedActivities.forEach(activity => {
        const date = new Date(activity.date);
        const formattedDate = date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        // if we lost drops it means some were spent so we should ignore this entry
        if (activity.end_drops < activity.start_drops) {
            return; // skip this activity if drops were lost
        }

        activity.drops_earned = activity.end_drops - activity.start_drops;

        const start_timestamp = new Date(activity.date + ' ' + activity.start_time);
        const end_timestamp = new Date(activity.date + ' ' + activity.end_time);

        activity.duration = Math.abs(end_timestamp - start_timestamp) / 36e5; // duration in hours
        
        totalDuration += activity.duration;
        totalDropsEarned+= activity.drops_earned;

        activityListHTML += `
            <div class="activity-item">
                <div class="activity-date">${formattedDate}</div>
                <div class="activity-details">
                    <span>Duration: <strong>${formatHoursToHHMM(activity.duration)}</strong></span>
                    <span>Drops: <strong>${(activity.drops_earned).toLocaleString()}</strong></span>
                </div>
            </div>
        `;
    });

    let dropsInBank = sortedActivities.at(-1).end_drops;
    // Presumably the last activity shows the current drops in the bank. Maybe.
    document.getElementById('dropsInBank').textContent = dropsInBank.toLocaleString();

        // Calculate average drops per hour
    const averageDropsPerHour = totalDuration > 0 ? totalDropsEarned / totalDuration : 0;
    
    // Create summary box
    let activitiesHTML = `
        <div class="activity-summary-box">
            <h3>Average Performance</h3>
            <div class="summary-stat">
                <span class="summary-label">Drops per Hour:</span>
                <span class="summary-value">${Math.round(averageDropsPerHour).toLocaleString()}</span>
            </div>
            <div class="summary-details">
                <span>Total Drops: ${totalDropsEarned.toLocaleString()}</span>
                <span>Total Hours: ${totalDuration.toFixed(2)}</span>
            </div>
        </div>
    ` + activityListHTML;
    
    console.log('Total activity duration (hours):', totalDuration.toFixed(2));
    console.log('Average drops per hour:', Math.round(averageDropsPerHour).toLocaleString());
    console.log('Total drops needed:', totalDropsNeeded);
    // This really doesn't belong here. 
    let remainingHours = (totalDropsNeeded - completedDrops - dropsInBank) / averageDropsPerHour;
    console.log("Remaining hours:", remainingHours);

    let hoursPerWeek = 3;
    let estimatedWeeks = remainingHours / hoursPerWeek;

    let estimatedCompletionDate = new Date();
    estimatedCompletionDate.setDate(estimatedCompletionDate.getDate() + estimatedWeeks * 7);

    
    console.log('Estimated Completion Date:', estimatedCompletionDate);
    
    document.getElementById('remainingDrops').textContent = formatNumber(totalDropsNeeded - completedDrops - dropsInBank);
    document.getElementById('completedDrops').textContent = formatNumber(dropsInBank + completedDrops);
    document.getElementById('estimatedCompletionDate').textContent = estimatedCompletionDate.toLocaleDateString();
    document.getElementById('dphRs').textContent = Math.round(averageDropsPerHour).toLocaleString();

         
    const dropProgressPercentage = totalDropsNeeded > 0 ? Math.round(((completedDrops + dropsInBank) / totalDropsNeeded) * 100) : 0;
    console.log("Drop Progress:", dropProgressPercentage);
    document.getElementById('dropProgressText').textContent = `${dropProgressPercentage}%`;
    document.getElementById('dropProgressBar').style.width = `${dropProgressPercentage}%`;

    activitiesContent.innerHTML = activitiesHTML;
}

// Number formating

function formatNumber(bigNumber){
   if (bigNumber > 1000000)
     return (bigNumber/1000000).toPrecision(4).toLocaleString() + "M";
   if (bigNumber > 100000)
     return (bigNumber/1000).toPrecision(4).toLocaleString() + "K";
   return bigNumber;
}


// Toggle panel functionality
const toggleBtn = document.getElementById('togglePanelBtn');
const closeBtn = document.getElementById('closePanelBtn');
const panel = document.getElementById('activitiesPanel');

function togglePanel() {
    panel.classList.toggle('open');
    toggleBtn.classList.toggle('panel-open');
}

toggleBtn.addEventListener('click', togglePanel);
closeBtn.addEventListener('click', togglePanel);

// Close panel when clicking outside
document.addEventListener('click', (e) => {
    if (panel.classList.contains('open') && 
        !panel.contains(e.target) && 
        !toggleBtn.contains(e.target)) {
        togglePanel();
    }
});
