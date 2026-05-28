import mysql.connector
import stripe

from logic.app_config import stripe_secret_key, webhook_mysql_connector_config

_sk = stripe_secret_key()
if _sk:
    stripe.api_key = _sk


def checkoutSessionCompleted(sessionID):
    print("run")

    session = stripe.checkout.Session.retrieve(sessionID)

    customerID = session["customer"]
    customerEmail = session["customer_details"]["email"]

    mydb = mysql.connector.connect(**webhook_mysql_connector_config())
    mycursor = mydb.cursor()

    try:
        mycursor.execute(
            """
            select userID from users where email = %(email)s
            """,
            {"email": customerEmail},
        )
        row = mycursor.fetchone()
        if row is None:
            print("no user belongs to that email")
            return

        userID = row[0]

        mycursor.execute(
            """
            update users set stripeCustomerID = %(customerID)s
            where email = %(email)s and stripeCustomerID is Null
            """,
            {"email": customerEmail, "customerID": customerID},
        )
        mydb.commit()
        customerSubscriptionID = session["subscription"]

        subscriptionData = stripe.Subscription.retrieve(customerSubscriptionID)
        mycursor.execute(
            """
            insert into premiumSubscription (
                userID, subscriptionID, subscriptionStart, subscriptionEnd,
                plan, repeatableStripeCustomerID, subscriptionStatus
            )
            values (
                %(userID)s, %(subID)s, FROM_UNIXTIME(%(subStart)s),
                FROM_UNIXTIME(%(subEnd)s), %(plan)s,
                %(repeatableStripeCustomerID)s, %(subscriptionStatus)s
            )
            """,
            {
                "userID": userID,
                "subID": customerSubscriptionID,
                "subStart": subscriptionData["current_period_start"],
                "subEnd": subscriptionData["current_period_end"],
                "plan": subscriptionData["items"]["data"][0]["price"]["id"],
                "repeatableStripeCustomerID": customerID,
                "subscriptionStatus": subscriptionData["status"],
            },
        )

        mycursor.execute(
            """
            update users set premiumUser = 1, dailyVotes = 30
            where userID = %(userID)s
            """,
            {"userID": userID},
        )

        mydb.commit()

    except Exception as e:
        print(e)
        return
    finally:
        mycursor.close()
        mydb.close()

    print("done")
