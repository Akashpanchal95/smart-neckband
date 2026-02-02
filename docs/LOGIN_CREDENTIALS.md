# Login Credentials

## Admin Panel Login
- **URL**: http://localhost:5173/admin/login
- **Email**: `admin@neckband.com`
- **Password**: `admin123`

**OR Create New Admin Account:**
- **URL**: http://localhost:5173/admin/register
- Fill in the registration form to create a new admin account
- After registration, you'll be redirected to login

## User Panel Login
- **URL**: http://localhost:5173/login (or main login page)
- **Email**: `john.doe@example.com` (or any of the user emails below)
- **Password**: `user123`

**OR Register New User Account:**
- Use the "Register" option on the login page
- Create a new account with any email and password

## All Available User Accounts

### Admin Account
- **Email**: `admin@neckband.com`
- **Password**: `admin123`
- **Role**: `admin`

### Regular User Accounts (all use password: `user123`)
1. **Email**: `john.doe@example.com`
   - **Password**: `user123`
   - **Full Name**: John Doe
   - **Phone**: +1-555-0101

2. **Email**: `jane.smith@example.com`
   - **Password**: `user123`
   - **Full Name**: Jane Smith
   - **Phone**: +1-555-0102

3. **Email**: `mike.johnson@example.com`
   - **Password**: `user123`
   - **Full Name**: Mike Johnson
   - **Phone**: +1-555-0103

4. **Email**: `sarah.williams@example.com`
   - **Password**: `user123`
   - **Full Name**: Sarah Williams
   - **Phone**: +1-555-0104

5. **Email**: `david.brown@example.com`
   - **Password**: `user123`
   - **Full Name**: David Brown
   - **Phone**: +1-555-0105

## Notes
- All passwords are hashed using bcrypt with 10 rounds
- Admin account has full access to admin panel
- Regular users can access the main dashboard and features
- If login fails, run `npm run setup-db` to reset the database
