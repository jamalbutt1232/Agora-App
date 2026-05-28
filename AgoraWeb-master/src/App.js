import React from 'react'
import { BrowserRouter, Route, Switch, Redirect } from "react-router-dom";
import AdminLayout from "layouts/Admin.js";
import AuthLayout from "layouts/Auth.js";
import { isLoggedIn } from 'Provider/Auth';
import Support from 'views/examples/support';
import Privacy from 'views/examples/privacy';
export const App = () => {

    return (
        <BrowserRouter>
            <Switch>
                <Route path="/auth/support" render={props => <Support {...props} />} />
                <Route path="/auth/privacypolicy" render={props => <Privacy {...props} />} />
                {isLoggedIn() ? <>
                    <Route path="/admin" render={props => <AdminLayout {...props} />} />
                    <Redirect from="/" to="/admin/index" />
                    <Redirect to="/admin/index" />
                </> : <>
                    <Route path="/auth" render={props => <AuthLayout {...props} />} />
                    <Redirect from="/" to="/auth/login" />
                    <Redirect to="/auth/login" />
                </>}

            </Switch>
        </BrowserRouter>
    )

}

export default App
