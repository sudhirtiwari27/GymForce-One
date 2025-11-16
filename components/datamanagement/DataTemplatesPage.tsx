import React from 'react';
import { ICONS } from '../../constants';
import Card from '../ui/Card';

const DataTemplatesPage: React.FC = () => {

    const handleDownloadTemplate = (explanations: string[], headers: string, data: string, filename: string) => {
        // Wrap each explanation in quotes to handle commas within the text
        const explanationRow = explanations.map(exp => `"${exp.replace(/"/g, '""')}"`).join(',');
        const csvContent = `${explanationRow}\n${headers}\n${data}`;
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const templates = [
        {
            icon: ICONS.users,
            title: "Member Data Template",
            description: "For bulk uploading new member profiles. Upload the completed file in the 'Members' -> 'Member list' page.",
            explanations: [
                "(Required) Full name of the member.",
                "(Optional) Unique code from the RFID card. Must be unique across all users.",
                "(Optional) Unique identifier from the fingerprint scanner. Must be unique across all users.",
                "(Optional) Additional profile code from the biometric machine.",
                "(Optional) Member's email address. Must be unique.",
                "(Required) Must be 'Male', 'Female', or 'Other'.",
                "(Required) Member's age in years.",
                "(Required) 10-digit mobile number without country code.",
                "(Required) Must match an existing Membership Plan name exactly.",
                "(Required) Date in YYYY-MM-DD format.",
                "(Optional) Date of birth in YYYY-MM-DD format.",
                "(Optional) Anniversary date in YYYY-MM-DD format.",
                "(Optional) Member's residential address.",
                "(Optional) Emergency contact number.",
                "(Optional) Name of emergency contact.",
                "(Optional) Any pre-existing medical conditions.",
                "(Optional) Name of the assigned personal trainer."
            ],
            headers: "name,idCardCode,fingerprintTemplateId,profileCode,email,gender,age,mobile,membershipPlan,joiningDate,dob,anniversaryDate,address,emergencyContact,emergencyContactName,medicalCondition,trainerName",
            data: "John Doe,RFID12345,FPID-ABC-123,PROF001,john.doe@example.com,Male,30,9876543210,Gold Monthly,2024-01-15,1994-05-20,,,,,,,Jane Smith",
            filename: "member_upload_template.csv"
        },
        {
            icon: ICONS.briefcase,
            title: "Employee Data Template",
            description: "For bulk uploading new employee profiles. Upload the completed file in the 'Employees' page.",
            explanations: [
                "(Required) Full name of the employee.",
                "(Optional) Unique code from the RFID card. Must be unique across all users.",
                "(Optional) Unique identifier from the fingerprint scanner. Must be unique across all users.",
                "(Optional) Additional profile code from the biometric machine.",
                "(Required) Must be 'Male', 'Female', or 'Other'.",
                "(Required) 10-digit mobile number without country code.",
                "(Required) e.g., 'Morning (6am-2pm)' or 'Evening'.",
                "(Optional) 'Active' or 'Inactive'. Defaults to 'Active'.",
                "(Required) Date in YYYY-MM-DD format.",
                "(Optional) Employee's email address. Must be unique.",
                "(Optional) Employee's residential address.",
                "(Optional) Alternate contact number.",
                "(Optional) Any remarks about the employee."
            ],
            headers: "name,idCardCode,fingerprintTemplateId,profileCode,gender,mobile,shiftTimings,employmentStatus,joiningDate,email,address,alternateContact,remarks",
            data: "Jane Smith,RFID67890,FPID-XYZ-789,PROF002,Female,9876543211,Morning,Active,2024-02-01,jane.s@example.com,456 Oak Ave,,,",
            filename: "employee_upload_template.csv"
        },
        {
            icon: ICONS.eye,
            title: "Visitor Data Template",
            description: "For bulk uploading new visitor enquiries. Upload the completed file in the 'Visitors' page.",
            explanations: [
                "(Required) Full name of the visitor.",
                "(Required) Must be 'Male', 'Female', or 'Other'.",
                "(Required) Visitor's age in years.",
                "(Required) 10-digit mobile number without country code.",
                "(Optional) Visitor's email address.",
                "(Required) Date of visit in YYYY-MM-DD format.",
                "(Optional) Any remarks or notes about the enquiry.",
                "(Optional) Date of birth in YYYY-MM-DD format."
            ],
            headers: "name,gender,age,mobile,email,visitDate,remarks,dob",
            data: "Peter Jones,Male,25,9876543212,peter.j@example.com,2024-07-20,Interested in PT,1999-03-10",
            filename: "visitor_upload_template.csv"
        },
        {
            icon: ICONS.check,
            title: "Attendance Log Template",
            description: "For bulk uploading attendance records. Upload the completed file in the 'Attendance' page. At least one ID (idCardCode, fingerprintTemplateId, profileCode) OR both name and userType must be provided to identify the user.",
            explanations: [
                 "(Optional) User's RFID Card Code. One of the ID fields is recommended for accurate matching.",
                "(Optional) User's Fingerprint Template ID.",
                "(Optional) User's Biometric Profile Code.",
                "(Required) Date of attendance in YYYY-MM-DD format.",
                "(Required) Must be 'Present' or 'Absent'.",
                "(Optional) Check-in time, e.g., '08:05 AM'. Recommended if status is 'Present'.",
                "(Optional) Any remarks about the attendance.",
                "(Required if no ID is provided) Full name of the user. Must match an existing Member or Employee.",
                "(Required if no ID is provided) Must be 'Member' or 'Employee'.",
            ],
            headers: "idCardCode,fingerprintTemplateId,profileCode,date,status,checkInTime,remarks,name,userType",
            data: "RFID12345,,PROF001,2024-07-20,Present,08:05 AM,Arrived early,John Doe,Member",
            filename: "attendance_upload_template.csv"
        },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Data Upload Templates</h2>

            <Card title="Download Templates" icon={ICONS.download}>
                <p className="text-gray-400 mb-6">
                    Use these templates to prepare your data for bulk upload. The first row of each template contains an explanation of the column. Ensure all required fields are filled correctly to avoid errors. The `mobile` number should be 10 digits without the country code, which will be added automatically.
                </p>
                <div className="space-y-6">
                    {templates.map(template => (
                        <div key={template.filename} className="bg-dark-3 p-4 rounded-lg flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div>
                                <h3 className="font-semibold text-white flex items-center">{template.icon} <span className="ml-2">{template.title}</span></h3>
                                <p className="text-sm text-gray-400 mt-1">{template.description}</p>
                            </div>
                            <button
                                onClick={() => handleDownloadTemplate(template.explanations, template.headers, template.data, template.filename)}
                                className="bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center w-full sm:w-auto transition-colors hover:bg-opacity-80"
                            >
                                {ICONS.download}<span className="ml-2">Download .csv</span>
                            </button>
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
};

export default DataTemplatesPage;