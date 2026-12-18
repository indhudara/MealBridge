# 🍱 MealBridge – Food Donation Platform

### Connecting Food Donors with NGOs to Reduce Food Waste

## 📌 About the Project

MealBridge is a full-stack food donation platform designed to connect food donors with NGOs. It helps donors share surplus food and enables NGOs to discover, claim, and distribute available food to people in need. The platform aims to reduce food wastage and promote efficient food redistribution through a simple and user-friendly interface.

## ✨ Key Features

- **User Authentication:** Secure user registration and login using JWT authentication.
- **Role-Based Access:** Separate functionalities for Donors and NGOs.
- **Food Listings:** Donors can create, view, edit, and manage food donations.
- **Search & Filtering:** Find food donations based on categories and availability.
- **Food Claim Management:** NGOs can claim and manage available food donations.
- **Pickup Verification:** Secure food pickup verification using a 4-digit code.
- **Donation Tracking:** Track donations from listing to successful distribution.
- **NGO Rating System:** Donors can rate NGOs after successful distribution.
- **Expiry Management:** Automatically manage food availability based on expiry time.
- **NGO Dashboard:** Manage claimed donations and track distribution activities.
- **Donor Dashboard:** Monitor donations and view donation statistics.

## 👥 User Roles & Functionalities

### 1. Donor

- Register and log in to the platform.
- Post surplus food donations.
- Edit or cancel unclaimed food listings.
- Track donation status.
- View NGO claim and pickup details.
- Rate NGOs after successful food distribution.

### 2. NGO

- Register and log in to the platform.
- Browse available food donations.
- Search and filter food listings.
- Claim suitable food donations.
- Verify food pickup using a 4-digit pickup code.
- Update food distribution status.
- Track claimed and distributed donations.

### 3. Visitor

- Browse available food donations.
- Search and filter food listings.
- View publicly available food details.

## 🔄 Application Workflow

1. Donors and NGOs register and log in based on their roles.
2. Donors post available surplus food details.
3. NGOs browse and search for available food donations.
4. NGOs claim suitable food donations.
5. A pickup code is generated for verification.
6. NGOs verify the pickup using the provided code.
7. NGOs update the donation status after distribution.
8. Donors can rate NGOs after successful distribution.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Python, Django |
| API Development | Django REST Framework |
| Database | SQLite |
| Authentication | JWT, Simple JWT |
| API Integration | REST APIs |
| Filtering | Django Filter |
| Version Control | Git, GitHub |
| Deployment | Vercel, Render |

## 🏗️ Project Architecture

MealBridge follows a client-server architecture.

- **Frontend:** React.js handles the user interface and user interactions.
- **Backend:** Django and Django REST Framework handle business logic and API requests.
- **Database:** SQLite stores user information, food listings, claims, and ratings.
- **Authentication:** JWT provides secure authentication and role-based access.

## 📂 Project Structure


MealBridge/
│
├── backend/
│   ├── claims/
│   ├── config/
│   ├── dashboards/
│   ├── listings/
│   ├── users/
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
└── README.md


## ⚙️ Installation & Setup

Follow these steps to run the project locally.

### Prerequisites

- Python 3.x
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/indhudara/MealBridge
cd MealBridge
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment:

**Windows:**

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Apply database migrations:

```bash
python manage.py migrate
```

Start the Django development server:

```bash
python manage.py runserver
```

Backend runs at:

`http://127.0.0.1:8000/`

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:3000/`

## 🔐 Authentication & Security

- JWT-based authentication using Simple JWT.
- Role-based authorization for Donors and NGOs.
- Protected routes for authenticated users.
- Restricted access to licensed NGO-only food listings.
- Secure pickup verification using unique 4-digit codes.

## 🌐 Live Demo

**MealBridge Application:**

https://meal-bridge-six.vercel.app/

## 🚀 Future Enhancements

- Email and SMS notifications for donation updates.
- Location-based food donation discovery.
- Advanced analytics for donation impact.
- Mobile application support.

## 👩‍💻 Developed By

**Dara Indhu**

Full-Stack Developer

---

⭐ If you find this project useful, consider giving it a star!
