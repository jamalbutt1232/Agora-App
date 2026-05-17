import stripe
import mysql.connector

stripe.api_key = "sk_test_51JdsA7JdKcC0qUEW3DlaSMPRGPfDaugF1gY8atmKxzQewy6thhaab0oWF8c6ul6BHpUFUkWtWBaDMBP6jtpOaiaT00VCEXdtBq"
mysqlConfig = {
    "host":"agoradb.cxob4drtisdj.us-east-2.rds.amazonaws.com",
    "user":"AgoraAdmin",
    "password":"CBDT8a_9FJg6qvCy",
    "database":"voterApp"
}
mydb = mysql.connector.connect(**mysqlConfig)


def checkoutSessionCompleted(sessionID):
    print("run")
    
    session = stripe.checkout.Session.retrieve(sessionID,)
    
    customerID = session['customer']
    customerEmail = session["customer_details"]['email']

 
    try:
        mycursor = mydb.cursor()

        # check if user with this email exists
        query = '''
            select userID from users where email = %(email)s
        '''
        mycursor.execute(query, {'email':customerEmail})
        row = mycursor.fetchone()
        if row is None:
            print("no user belongs to that email")
            mycursor.close()
            return # email not in database

        userID = row[0]

        # update stripecustomerID field if null
        query = '''
            update users set stripeCustomerID = %(customerID)s
            where email = %(email)s and stripeCustomerID is Null;
        '''
        mycursor.execute(query, {'email':customerEmail, 'customerID':customerID})
        mydb.commit()
        customerSubscriptionID = session['subscription']
 
        subscriptionData = stripe.Subscription.retrieve(customerSubscriptionID)
        query = '''
            insert into premiumSubscription (userID, subscriptionID, subscriptionStart, subscriptionEnd, plan, repeatableStripeCustomerID, subscriptionStatus)
            values ( %(userID)s, %(subID)s, FROM_UNIXTIME(%(subStart)s), FROM_UNIXTIME(%(subEnd)s), %(plan)s, %(repeatableStripeCustomerID)s, %(subscriptionStatus)s);
        '''       

        mycursor.execute(query, {
            'userID':userID, 
            'subID':customerSubscriptionID,
            'subStart':subscriptionData["current_period_start"],
            'subEnd':subscriptionData["current_period_end"],
            'plan': subscriptionData['items']['data'][0]['price']['id'],
            'repeatableStripeCustomerID':customerID,
            'subscriptionStatus':subscriptionData["status"]
            }
        )

        query = '''
            update users set premiumUser = 1, dailyVotes = 30 where userID = %(userID)s;
        '''
        mycursor.execute(query, {
            'userID':userID, 
        })

        
        mydb.commit()



    except Exception as e:
        print(e)
        mycursor.close()
        return
    
    mycursor.close()
    print("done")
    return