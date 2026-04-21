// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract HostelLeaveSystem is ReentrancyGuard {
    enum Role { None, Student, Parent, HOD, Warden, Watchman }
    enum Status { Pending, ApprovedByParent, ApprovedByHOD, ApprovedByWarden, FullyApproved, Rejected, Expired }

    struct LeaveRequest {
        uint256 id;
        address student;
        address parent;
        string reason;
        string destination;
        uint256 startTime;
        uint256 endTime;
        uint256 approvalFlags; // Using uint256 for gas efficiency
        Status status;
        uint256 createdAt;
    }

    mapping(address => Role) public roles;
    mapping(uint256 => LeaveRequest) public requests;
    mapping(address => uint256) public activeRequestCount;
    uint256 public requestCounter;
    uint256 public constant EXPIRY_TIME = 7 days;
    uint256 public constant MAX_ACTIVE_REQUESTS = 5;

    // Approval flags
    uint256 constant APPROVED_BY_PARENT = 1;
    uint256 constant APPROVED_BY_HOD = 2;
    uint256 constant APPROVED_BY_WARDEN = 4;

    event RoleRegistered(address indexed user, Role role);
    event RequestCreated(uint256 indexed id, address indexed student);
    event RequestApproved(uint256 indexed id, Role approver);
    event RequestRejected(uint256 indexed id, Role rejector);
    event RequestExpired(uint256 indexed id);
    event NotificationToWatchman(uint256 indexed id);

    modifier onlyRole(Role _role) {
        require(roles[msg.sender] == _role, "Unauthorized role");
        _;
    }

    modifier requestExists(uint256 _id) {
        require(_id > 0 && _id <= requestCounter, "Request does not exist");
        _;
    }

    modifier notExpired(uint256 _id) {
        LeaveRequest storage req = requests[_id];
        if (block.timestamp > req.createdAt + EXPIRY_TIME && req.status != Status.FullyApproved && req.status != Status.Rejected) {
            req.status = Status.Expired;
            activeRequestCount[req.student]--;
            emit RequestExpired(_id);
        }
        require(req.status != Status.Expired, "Request expired");
        require(req.status != Status.Rejected, "Request already rejected");
        require(req.status != Status.FullyApproved, "Request already fully approved");
        _;
    }

    function registerRole(Role _role) external {
        require(roles[msg.sender] == Role.None, "Role already assigned");
        require(_role != Role.None, "Invalid role");
        roles[msg.sender] = _role;
        emit RoleRegistered(msg.sender, _role);
    }

    function createRequest(address _parent, string memory _reason, string memory _destination, uint256 _startTime, uint256 _endTime) 
        external 
        onlyRole(Role.Student) 
        nonReentrant
    {
        require(activeRequestCount[msg.sender] < MAX_ACTIVE_REQUESTS, "Too many active requests");
        require(_startTime > block.timestamp && _endTime > _startTime, "Invalid dates");
        require(roles[_parent] == Role.Parent, "Invalid parent address");
        require(bytes(_reason).length > 0, "Reason cannot be empty");
        require(bytes(_destination).length > 0, "Destination cannot be empty");

        requestCounter++;
        activeRequestCount[msg.sender]++;
        requests[requestCounter] = LeaveRequest({
            id: requestCounter,
            student: msg.sender,
            parent: _parent,
            reason: _reason,
            destination: _destination,
            startTime: _startTime,
            endTime: _endTime,
            approvalFlags: 0,
            status: Status.Pending,
            createdAt: block.timestamp
        });
        emit RequestCreated(requestCounter, msg.sender);
    }

    function approveAsParent(uint256 _id) external onlyRole(Role.Parent) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.parent == msg.sender, "Not the assigned parent");
        require(req.status == Status.Pending, "Not pending parent approval");

        req.approvalFlags |= APPROVED_BY_PARENT;
        req.status = Status.ApprovedByParent;
        emit RequestApproved(_id, Role.Parent);
    }

    function rejectAsParent(uint256 _id) external onlyRole(Role.Parent) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.parent == msg.sender, "Not the assigned parent");

        req.status = Status.Rejected;
        activeRequestCount[req.student]--;
        emit RequestRejected(_id, Role.Parent);
    }

    function approveAsHOD(uint256 _id) external onlyRole(Role.HOD) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.status == Status.ApprovedByParent, "Not approved by parent yet");

        req.approvalFlags |= APPROVED_BY_HOD;
        req.status = Status.ApprovedByHOD;
        emit RequestApproved(_id, Role.HOD);
    }

    function rejectAsHOD(uint256 _id) external onlyRole(Role.HOD) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.status == Status.ApprovedByParent, "Not ready for HOD");

        req.status = Status.Rejected;
        activeRequestCount[req.student]--;
        emit RequestRejected(_id, Role.HOD);
    }

    function approveAsWarden(uint256 _id) external onlyRole(Role.Warden) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.status == Status.ApprovedByHOD, "Not approved by HOD yet");

        req.approvalFlags |= APPROVED_BY_WARDEN;
        req.status = Status.ApprovedByWarden;
        emit RequestApproved(_id, Role.Warden);
    }

    function rejectAsWarden(uint256 _id) external onlyRole(Role.Warden) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.status == Status.ApprovedByHOD, "Not ready for warden");

        req.status = Status.Rejected;
        activeRequestCount[req.student]--;
        emit RequestRejected(_id, Role.Warden);
    }

    function finalizeApproval(uint256 _id) external onlyRole(Role.Warden) requestExists(_id) notExpired(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.status == Status.ApprovedByWarden, "Not fully approved yet");

        req.status = Status.FullyApproved;
        activeRequestCount[req.student]--;
        emit NotificationToWatchman(_id);
    }

    function cancelRequest(uint256 _id) external onlyRole(Role.Student) requestExists(_id) {
        LeaveRequest storage req = requests[_id];
        require(req.student == msg.sender, "Not your request");
        require(req.status == Status.Pending, "Can only cancel pending requests");
        req.status = Status.Rejected;
        activeRequestCount[msg.sender]--;
        emit RequestRejected(_id, Role.Student);
    }

    function getRole(address _user) external view returns (Role) {
        return roles[_user];
    }

    function getRequest(uint256 _id) external view returns (LeaveRequest memory) {
        return requests[_id];
    }

    function getRequestsByStudent(address _student) external view returns (uint256[] memory) {
        uint256[] memory ids = new uint256[](requestCounter);
        uint256 count = 0;
        for (uint256 i = 1; i <= requestCounter; i++) {
            if (requests[i].student == _student) {
                ids[count] = i;
                count++;
            }
        }
        uint256[] memory result = new uint256[](count);
        for (uint256 j = 0; j < count; j++) {
            result[j] = ids[j];
        }
        return result;
    }

    function getApprovedRequests() external view returns (uint256[] memory) {
        uint256[] memory ids = new uint256[](requestCounter);
        uint256 count = 0;
        for (uint256 i = 1; i <= requestCounter; i++) {
            if (requests[i].status == Status.FullyApproved) {
                ids[count] = i;
                count++;
            }
        }
        uint256[] memory result = new uint256[](count);
        for (uint256 j = 0; j < count; j++) {
            result[j] = ids[j];
        }
        return result;
    }
}