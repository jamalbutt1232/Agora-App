"""Citizen API — public figures (route registration)."""
from logic.user_figures_browse import (
    getNotvotedThisWeek,
    getPublicFigure,
    getPublicFigureDetail,
    getVotedThisWeekPublicFigure,
)
from logic.user_figures_favourites import (
    addFavouriteBallot,
    addFavouritePublicFigure,
    getAllFavourites,
    getFavPublicFigure,
    removeFavouriteBallot,
    removeFavouritePublicFigure,
)
from logic.user_figures_ranking import (
    likesDislikesRanking,
    mostGoldenLikes,
    mostLikedDisliked,
)
from logic.user_figures_vote import (
    getPublicFigureTrend,
    getPublicFigureVotes,
    voteOnPublicFigure,
)


def register_user_figure_routes(api):
    api.add_resource(getPublicFigure, "/user/getPublicFigures")
    api.add_resource(voteOnPublicFigure, "/user/voteOnPublicFigure")
    api.add_resource(getPublicFigureVotes, "/user/getPublicFigureVotes")
    api.add_resource(getPublicFigureTrend, "/user/getPublicFigureTrend")
    api.add_resource(addFavouritePublicFigure, "/user/addFavouritePublicFigure")
    api.add_resource(removeFavouritePublicFigure, "/user/removeFavouritePublicFigure")
    api.add_resource(getFavPublicFigure, "/user/getFavPublicFigure")
    api.add_resource(addFavouriteBallot, "/user/addFavouriteBallot")
    api.add_resource(removeFavouriteBallot, "/user/removeFavouriteBallot")
    api.add_resource(getAllFavourites, "/user/getAllFavourites")
    api.add_resource(mostGoldenLikes, "/user/mostGoldenLikes")
    api.add_resource(mostLikedDisliked, "/user/mostLikedDisliked")
    api.add_resource(likesDislikesRanking, "/user/likesDislikesRanking")
    api.add_resource(getNotvotedThisWeek, "/user/getNotvotedThisWeek")
    api.add_resource(getPublicFigureDetail, "/user/getPublicFigure")
    api.add_resource(getVotedThisWeekPublicFigure, "/user/getVotedThisWeekPublicFigure")
